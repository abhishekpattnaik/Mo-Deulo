/**
 * The devotee social layer: public profiles, following each other, posts,
 * likes and reports.
 *
 * PRIVACY BOUNDARY. A public profile is exactly the columns of
 * `public_profiles` plus counts. Nothing in this module reads birth details,
 * the family vault, Kundli data, gotra or bookings, and no query here joins
 * those tables. `PUBLIC_PROFILE` below is the one list of what is shown.
 */
import { randomUUID } from "node:crypto";
import { SOCIAL, STORAGE } from "../../config/constants.js";
import { asUser, query } from "../../core/db.js";
import { AppError, badRequest, notFound } from "../../core/errors.js";
import { storage } from "../../providers/storage/index.js";

/** Every field of a public profile. `$1` is the viewer. */
const PUBLIC_PROFILE = `
  pr.user_id as id, pr.display_name, pr.bio, pr.city_id, pr.avatar_path,
  (select count(*) from user_follows f where f.followee_id = pr.user_id)::int as follower_count,
  (select count(*) from user_follows f where f.follower_id = pr.user_id)::int as following_count,
  (select count(*) from temple_follows t where t.user_id = pr.user_id)::int as temple_count,
  (select count(*) from user_posts p where p.user_id = pr.user_id and p.removed_at is null)::int as post_count,
  exists (select 1 from user_follows f where f.follower_id = $1 and f.followee_id = pr.user_id) as is_following,
  (pr.user_id = $1) as is_me`;

/** Posts hidden from everyone but their author: removed by an admin, or reported often enough to wait for review. */
const VISIBLE = `p.removed_at is null and (p.user_id = $1
  or (select count(*) from post_reports r where r.post_id = p.id and r.status = 'open') < ${SOCIAL.autoHideReports})`;

const POST = `
  p.id, p.body, p.image_path, p.created_at, p.user_id as author_id, pr.display_name as author_name, pr.avatar_path as author_avatar,
  (select count(*) from post_likes l where l.post_id = p.id)::int as like_count,
  exists (select 1 from post_likes l where l.post_id = p.id and l.user_id = $1) as liked,
  (p.user_id = $1) as mine`;

interface ProfileRow { avatar_path: string | null; [key: string]: unknown }
interface PostRow { id: string; body: string; image_path: string | null; created_at: Date; author_id: string; author_name: string; author_avatar: string | null; like_count: number; liked: boolean; mine: boolean }

const avatarUrl = (path: string | null) => (path ? storage.publicUrl(STORAGE.avatarBucket, path) : null);
const showProfile = ({ avatar_path, ...profile }: ProfileRow) => ({ ...profile, avatar_url: avatarUrl(avatar_path) });
const showPost = ({ image_path, author_id, author_name, author_avatar, ...post }: PostRow) => ({
  type: "devotee" as const,
  ...post,
  image_url: image_path ? storage.publicUrl(STORAGE.postImageBucket, image_path) : null,
  author: { id: author_id, display_name: author_name, avatar_url: avatarUrl(author_avatar) },
});

function image(input: { content_type: string; data_base64: string }) {
  const extension = STORAGE.proofTypes[input.content_type];
  if (!extension) throw badRequest("The image must be a JPEG, PNG or WebP.");
  const bytes = Buffer.from(input.data_base64, "base64");
  if (bytes.length === 0 || bytes.length > STORAGE.proofMaxBytes) throw badRequest("The image is empty or too large.");
  return { bytes, extension, contentType: input.content_type };
}

// ---- Profiles ----

const profileOf = async (viewerId: string, userId: string) => {
  const row = (await query<ProfileRow>(`select ${PUBLIC_PROFILE} from public_profiles pr where pr.user_id = $2`, [viewerId, userId])).rows[0];
  return row ? showProfile(row) : null;
};

/** The signed-in devotee's own public profile, or null if they have not made one. */
export const myProfile = async (userId: string) => ({ profile: await profileOf(userId, userId) });

export async function saveMyProfile(userId: string, input: { display_name: string; bio?: string; city_id?: string }) {
  if (input.city_id && !(await query("select 1 from cities where id = $1", [input.city_id])).rowCount) throw badRequest("That city is not known.");
  await asUser(userId, (db) => db.query(
    `insert into public_profiles (user_id, display_name, bio, city_id) values ($1, $2, $3, $4)
     on conflict (user_id) do update set display_name = excluded.display_name, bio = excluded.bio, city_id = excluded.city_id, updated_at = now()`,
    [userId, input.display_name, input.bio ?? null, input.city_id ?? null]));
  return myProfile(userId);
}

export async function setMyAvatar(userId: string, input: { content_type: string; data_base64: string } | null) {
  const current = (await query<{ avatar_path: string | null }>("select avatar_path from public_profiles where user_id = $1", [userId])).rows[0];
  if (!current) throw new AppError(409, "NO_PUBLIC_PROFILE", "Create your public profile first.");
  let path: string | null = null;
  if (input) {
    const file = image(input);
    path = await storage.upload(STORAGE.avatarBucket, `${userId}/${randomUUID()}.${file.extension}`, file.bytes, file.contentType);
  }
  await asUser(userId, (db) => db.query("update public_profiles set avatar_path = $2, updated_at = now() where user_id = $1", [userId, path]));
  if (current.avatar_path) await storage.remove(STORAGE.avatarBucket, current.avatar_path);
  return myProfile(userId);
}

/** Removes the public profile: the devotee has no public page, and their posts go with it. */
export async function deleteMyProfile(userId: string) {
  const files = await query<{ image_path: string | null }>("select image_path from user_posts where user_id = $1 and image_path is not null", [userId]);
  const avatar = (await query<{ avatar_path: string | null }>("select avatar_path from public_profiles where user_id = $1", [userId])).rows[0]?.avatar_path;
  await asUser(userId, async (db) => {
    await db.query("delete from user_posts where user_id = $1", [userId]);
    await db.query("delete from user_follows where follower_id = $1", [userId]);
    await db.query("delete from public_profiles where user_id = $1", [userId]);
  });
  await query("delete from user_follows where followee_id = $1", [userId]);
  for (const { image_path } of files.rows) await storage.remove(STORAGE.postImageBucket, image_path!);
  if (avatar) await storage.remove(STORAGE.avatarBucket, avatar);
  return { profile: null };
}

/** Devotees with a public profile, by name. Never includes the viewer. */
export const findPeople = async (viewerId: string, search?: string) =>
  (await query<ProfileRow>(
    `select ${PUBLIC_PROFILE} from public_profiles pr
     where pr.user_id <> $1 and ($2::text is null or pr.display_name ilike '%' || $2 || '%')
     order by follower_count desc, pr.display_name limit $3`,
    [viewerId, search?.trim() || null, SOCIAL.pageSize])).rows.map(showProfile);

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
  return { user_ids: await following(userId) };
}

// ---- Posts ----

const postsWhere = async (viewerId: string, where: string, params: unknown[]) =>
  (await query<PostRow>(
    `select ${POST} from user_posts p join public_profiles pr on pr.user_id = p.user_id
     where ${VISIBLE} and ${where} order by p.created_at desc limit ${SOCIAL.pageSize}`,
    [viewerId, ...params])).rows.map(showPost);

const postsBy = (viewerId: string, userId: string) => postsWhere(viewerId, "p.user_id = $2", [userId]);

/** For the feed: the devotee's own posts and those of the devotees they follow. */
export const feedPosts = (viewerId: string) =>
  postsWhere(viewerId, "(p.user_id = $1 or p.user_id in (select f.followee_id from user_follows f where f.follower_id = $1))", []);

export async function createPost(userId: string, input: { body: string; image?: { content_type: string; data_base64: string } }) {
  if (!(await query("select 1 from public_profiles where user_id = $1", [userId])).rowCount) {
    throw new AppError(409, "NO_PUBLIC_PROFILE", "Create your public profile before posting.");
  }
  const today = Number((await query<{ n: string }>("select count(*) as n from user_posts where user_id = $1 and created_at > now() - interval '1 day'", [userId])).rows[0]!.n);
  if (today >= SOCIAL.maxPostsPerDay) throw new AppError(429, "TOO_MANY_POSTS", "You have posted a lot today. Please try again tomorrow.");

  let path: string | null = null;
  if (input.image) {
    const file = image(input.image);
    path = await storage.upload(STORAGE.postImageBucket, `${userId}/${randomUUID()}.${file.extension}`, file.bytes, file.contentType);
  }
  const id = await asUser(userId, async (db) =>
    (await db.query<{ id: string }>("insert into user_posts (user_id, body, image_path) values ($1, $2, $3) returning id", [userId, input.body, path])).rows[0]!.id);
  return (await postsWhere(userId, "p.id = $2", [id]))[0];
}

/** Deletes the devotee's own post and its image. Someone else's post is simply not found. */
export async function deletePost(userId: string, postId: string) {
  const gone = await asUser(userId, async (db) =>
    (await db.query<{ image_path: string | null }>("delete from user_posts where id::text = $1 and user_id = $2 returning image_path", [postId, userId])).rows[0]);
  if (!gone) throw notFound("That post");
  if (gone.image_path) await storage.remove(STORAGE.postImageBucket, gone.image_path);
  return { ok: true };
}

async function visiblePost(viewerId: string, postId: string) {
  const post = (await postsWhere(viewerId, "p.id::text = $2", [postId]))[0];
  if (!post) throw notFound("That post");
  return post;
}

export async function setLiked(userId: string, postId: string, liked: boolean) {
  const post = await visiblePost(userId, postId);
  await asUser(userId, (db) => liked
    ? db.query("insert into post_likes (post_id, user_id) values ($1, $2) on conflict do nothing", [post.id, userId])
    : db.query("delete from post_likes where post_id = $1 and user_id = $2", [post.id, userId]));
  return visiblePost(userId, postId);
}

/** Reports a post for an admin to review. Reporting the same post again changes nothing. */
export async function reportPost(userId: string, postId: string, reason?: string) {
  const post = await visiblePost(userId, postId);
  if (post.mine) throw badRequest("You cannot report your own post. You can delete it.");
  await asUser(userId, (db) => db.query(
    "insert into post_reports (post_id, reporter_id, reason) values ($1, $2, $3) on conflict (post_id, reporter_id) do nothing", [post.id, userId, reason ?? null]));
  return { ok: true };
}

// ---- The admin's report queue ----

/** Posts with open reports, most reported first. Reporters are counted, never named. */
export const reportQueue = async () =>
  (await query<{ image_path: string | null }>(
    `select p.id as post_id, p.body, p.image_path, p.created_at, p.user_id as author_id, pr.display_name as author_name,
            count(r.id)::int as report_count, min(r.created_at) as first_reported_at,
            coalesce(array_agg(r.reason) filter (where r.reason is not null), '{}') as reasons
     from post_reports r join user_posts p on p.id = r.post_id left join public_profiles pr on pr.user_id = p.user_id
     where r.status = 'open' and p.removed_at is null
     group by p.id, pr.display_name order by report_count desc, first_reported_at`)).rows
    .map(({ image_path, ...row }) => ({ ...row, image_url: image_path ? storage.publicUrl(STORAGE.postImageBucket, image_path) : null }));

/** Removes a reported post from view, or dismisses its reports and leaves it up. */
export async function decideReports(postId: string, action: "remove" | "dismiss", adminId: string) {
  const post = (await query<{ image_path: string | null }>("select image_path from user_posts where id::text = $1 and removed_at is null", [postId])).rows[0];
  if (!post) throw notFound("That post");
  if (action === "remove") {
    await query("update user_posts set removed_at = now(), removed_by = $2, image_path = null where id::text = $1", [postId, adminId]);
    if (post.image_path) await storage.remove(STORAGE.postImageBucket, post.image_path);
  }
  await query(
    "update post_reports set status = $2, resolved_by = $3, resolved_at = now() where post_id::text = $1 and status = 'open'",
    [postId, action === "remove" ? "removed" : "dismissed", adminId]);
  return reportQueue();
}
