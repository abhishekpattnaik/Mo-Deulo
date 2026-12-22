/**
 * Devotees' public profiles, following each other, and the admin's report queue.
 *
 * PRIVACY BOUNDARY. A public profile is exactly the columns of
 * `public_profiles` plus counts. Nothing in this module reads birth details,
 * the family vault, Kundli data, gotra, phone, email or bookings, and no
 * query here joins those tables. `PUBLIC_PROFILE` is the one list of what is shown.
 */
import { randomUUID } from "node:crypto";
import { SOCIAL, STORAGE } from "../../config/constants.js";
import { asUser, query } from "../../core/db.js";
import { AppError, badRequest, notFound } from "../../core/errors.js";
import { storage } from "../../providers/storage/index.js";
import { notify } from "./notifications.js";
import { imagePaths, postsBy, readImage, removeFiles, type ImageInput } from "./posts.js";

/** Every field of a public profile. `$1` is the viewer. */
const PUBLIC_PROFILE = `
  pr.user_id as id, pr.display_name, pr.username, pr.bio, pr.city_id, pr.avatar_path, pr.is_mock,
  exists (select 1 from pandits pa where pa.user_id = pr.user_id and pa.kyc_status = 'verified') as verified,
  (select count(*) from user_follows f where f.followee_id = pr.user_id)::int as follower_count,
  (select count(*) from user_follows f where f.follower_id = pr.user_id)::int as following_count,
  (select count(*) from temple_follows t where t.user_id = pr.user_id)::int as temple_count,
  (select count(*) from user_posts p where p.user_id = pr.user_id and p.removed_at is null)::int as post_count,
  exists (select 1 from user_follows f where f.follower_id = $1 and f.followee_id = pr.user_id) as is_following,
  (pr.user_id = $1) as is_me`;

interface ProfileRow { avatar_path: string | null; [key: string]: unknown }
const avatarUrl = (path: string | null) => (path ? storage.publicUrl(STORAGE.avatarBucket, path) : null);
const showProfile = ({ avatar_path, ...profile }: ProfileRow) => ({ ...profile, avatar_url: avatarUrl(avatar_path) });

const UNIQUE_VIOLATION = "23505";

// ---- Profiles ----

const profileOf = async (viewerId: string, userId: string) => {
  const row = (await query<ProfileRow>(`select ${PUBLIC_PROFILE} from public_profiles pr where pr.user_id = $2`, [viewerId, userId])).rows[0];
  return row ? showProfile(row) : null;
};

/** The signed-in devotee's own public profile, or null if they have not made one. */
export const myProfile = async (userId: string) => ({ profile: await profileOf(userId, userId) });

export async function saveMyProfile(userId: string, input: { display_name: string; username: string; bio?: string; city_id?: string }) {
  if (input.city_id && !(await query("select 1 from cities where id = $1", [input.city_id])).rowCount) throw badRequest("That city is not known.");
  try {
    await asUser(userId, (db) => db.query(
      `insert into public_profiles (user_id, display_name, username, bio, city_id) values ($1, $2, $3, $4, $5)
       on conflict (user_id) do update set display_name = excluded.display_name, username = excluded.username,
         bio = excluded.bio, city_id = excluded.city_id, updated_at = now()`,
      [userId, input.display_name, input.username, input.bio ?? null, input.city_id ?? null]));
  } catch (error) {
    if ((error as { code?: string }).code === UNIQUE_VIOLATION) throw new AppError(409, "USERNAME_TAKEN", "That username is taken. Please choose another.");
    throw error;
  }
  return myProfile(userId);
}

export async function setMyAvatar(userId: string, input: ImageInput | null) {
  const current = (await query<{ avatar_path: string | null }>("select avatar_path from public_profiles where user_id = $1", [userId])).rows[0];
  if (!current) throw new AppError(409, "NO_PUBLIC_PROFILE", "Create your public profile first.");
  let path: string | null = null;
  if (input) {
    const file = readImage(input);
    path = await storage.upload(STORAGE.avatarBucket, `${userId}/${randomUUID()}.${file.extension}`, file.bytes, file.contentType);
  }
  await asUser(userId, (db) => db.query("update public_profiles set avatar_path = $2, updated_at = now() where user_id = $1", [userId, path]));
  if (current.avatar_path) await storage.remove(STORAGE.avatarBucket, current.avatar_path);
  return myProfile(userId);
}

/** Removes the public profile: the devotee has no public page, and their posts, comments and follows go with it. */
export async function deleteMyProfile(userId: string) {
  const posts = (await query<{ id: string }>("select id from user_posts where user_id = $1", [userId])).rows.map((r) => r.id);
  const files = await imagePaths(posts);
  const avatar = (await query<{ avatar_path: string | null }>("select avatar_path from public_profiles where user_id = $1", [userId])).rows[0]?.avatar_path;
  await asUser(userId, async (db) => {
    await db.query("delete from user_posts where user_id = $1", [userId]);
    await db.query("delete from post_comments where user_id = $1", [userId]);
    await db.query("delete from user_follows where follower_id = $1", [userId]);
    await db.query("delete from public_profiles where user_id = $1", [userId]);
  });
  await query("delete from user_follows where followee_id = $1", [userId]);
  await removeFiles(files);
  if (avatar) await storage.remove(STORAGE.avatarBucket, avatar);
  return { profile: null };
}

/** Devotees with a public profile, by name or username. Never includes the viewer. */
export const findPeople = async (viewerId: string, search?: string, limit: number = SOCIAL.pageSize) =>
  (await query<ProfileRow>(
    `select ${PUBLIC_PROFILE} from public_profiles pr
     where pr.user_id <> $1 and ($2::text is null or pr.display_name ilike '%' || $2 || '%' or pr.username ilike '%' || $2 || '%')
     order by follower_count desc, pr.display_name limit ${limit}`,
    [viewerId, search?.trim().replace(/^@/, "") || null])).rows.map(showProfile);

/** A devotee's public page: their profile and their posts. */
export async function person(viewerId: string, userId: string) {
  const profile = await profileOf(viewerId, userId);
  if (!profile) throw notFound("That devotee");
  return { profile, posts: await postsBy(viewerId, userId) };
}

// ---- Following each other ----

export const following = (userId: string) =>
  asUser(userId, async (db) =>
    (await db.query<{ followee_id: string }>("select followee_id from user_follows where follower_id = $1 order by created_at", [userId])).rows.map((r) => r.followee_id));

export async function setFollowingPerson(userId: string, otherId: string, follow: boolean) {
  if (userId === otherId) throw badRequest("You cannot follow yourself.");
  if (!(await query("select 1 from public_profiles where user_id = $1", [otherId])).rowCount) throw notFound("That devotee");
  await asUser(userId, (db) => follow
    ? db.query("insert into user_follows (follower_id, followee_id) values ($1, $2) on conflict do nothing", [userId, otherId])
    : db.query("delete from user_follows where follower_id = $1 and followee_id = $2", [userId, otherId]));
  if (follow) await notify({ userId: otherId, kind: "follow", actorId: userId });
  return { user_ids: await following(userId) };
}

/** The devotees who follow someone, or whom they follow, as public profiles. */
export async function connections(viewerId: string, userId: string, which: "followers" | "following") {
  if (!(await query("select 1 from public_profiles where user_id = $1", [userId])).rowCount) throw notFound("That devotee");
  const [mine, theirs] = which === "followers" ? ["followee_id", "follower_id"] : ["follower_id", "followee_id"];
  return (await query<ProfileRow>(
    `select ${PUBLIC_PROFILE} from user_follows uf join public_profiles pr on pr.user_id = uf.${theirs}
     where uf.${mine} = $2 order by uf.created_at desc limit ${SOCIAL.listSize}`, [viewerId, userId])).rows.map(showProfile);
}

/**
 * The bar at the top of the feed: the temples the devotee follows, live ones
 * first, then the devotees they follow who posted recently.
 */
export async function feedBar(userId: string) {
  const temples = (await query<{ cover: string | null }>(
    `select t.id, t.name, (select ph.path from temple_photos ph where ph.temple_id = t.id and ph.is_cover) as cover,
            exists (select 1 from darshan_schedules d where d.temple_id = t.id and d.state = 'live') as live
     from temple_follows f join temples t on t.id = f.temple_id where f.user_id = $1 order by live desc, f.created_at`, [userId])).rows;
  const people = (await query<{ avatar_path: string | null }>(
    `select pr.user_id as id, pr.display_name, pr.username, pr.avatar_path,
            exists (select 1 from pandits pa where pa.user_id = pr.user_id and pa.kyc_status = 'verified') as verified
     from user_follows f join public_profiles pr on pr.user_id = f.followee_id
     where f.follower_id = $1 and exists (
       select 1 from user_posts p where p.user_id = pr.user_id and p.removed_at is null and p.created_at > now() - make_interval(days => ${SOCIAL.recentPosterDays}))
     order by (select max(p.created_at) from user_posts p where p.user_id = pr.user_id) desc limit ${SOCIAL.pageSize}`, [userId])).rows;
  return {
    temples: temples.map(({ cover, ...t }) => ({ ...t, image_url: cover ? storage.publicUrl(STORAGE.templeBucket, cover) : null })),
    people: people.map(({ avatar_path, ...p }) => ({ ...p, avatar_url: avatarUrl(avatar_path) })),
  };
}

// ---- Reports and the admin's queue ----

/** Reports a devotee's post for an admin to review. Reporting the same post again changes nothing. */
export async function reportPost(userId: string, postId: string, reason?: string) {
  const target = (await query<{ id: string; user_id: string }>("select id, user_id from user_posts where id::text = $1 and removed_at is null", [postId])).rows[0];
  if (!target) throw notFound("That post");
  if (target.user_id === userId) throw badRequest("You cannot report your own post. You can delete it.");
  await asUser(userId, (db) => db.query(
    "insert into post_reports (post_id, reporter_id, reason) values ($1, $2, $3) on conflict (post_id, reporter_id) do nothing", [target.id, userId, reason ?? null]));
  return { ok: true };
}

/** Posts with open reports, most reported first. Reporters are counted, never named. */
export const reportQueue = async () =>
  (await query<{ image_path: string | null }>(
    `select p.id as post_id, p.body, (select i.path from post_images i where i.post_id = p.id order by i.position limit 1) as image_path,
            p.created_at, p.user_id as author_id, pr.display_name as author_name,
            count(r.id)::int as report_count, min(r.created_at) as first_reported_at,
            coalesce(array_agg(r.reason) filter (where r.reason is not null), '{}') as reasons
     from post_reports r join user_posts p on p.id = r.post_id left join public_profiles pr on pr.user_id = p.user_id
     where r.status = 'open' and p.removed_at is null
     group by p.id, pr.display_name order by report_count desc, first_reported_at`)).rows
    .map(({ image_path, ...row }) => ({ ...row, image_url: image_path ? storage.publicUrl(STORAGE.postImageBucket, image_path) : null }));

/** Removes a reported post from view, or dismisses its reports and leaves it up. */
export async function decideReports(postId: string, action: "remove" | "dismiss", adminId: string) {
  const target = (await query<{ id: string }>("select id from user_posts where id::text = $1 and removed_at is null", [postId])).rows[0];
  if (!target) throw notFound("That post");
  if (action === "remove") {
    const files = await imagePaths([target.id]);
    await query("update user_posts set removed_at = now(), removed_by = $2 where id = $1", [target.id, adminId]);
    await query("delete from post_images where post_id = $1", [target.id]);
    await removeFiles(files);
  }
  await query(
    "update post_reports set status = $2, resolved_by = $3, resolved_at = now() where post_id = $1 and status = 'open'",
    [target.id, action === "remove" ? "removed" : "dismissed", adminId]);
  return reportQueue();
}
