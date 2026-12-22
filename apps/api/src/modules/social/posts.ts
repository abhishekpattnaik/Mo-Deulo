/**
 * Posts, read the same way wherever they are shown: the feed, a profile, a
 * temple, Search, a saved list or a single post.
 *
 * There are two kinds of post, in two tables: a temple's or the platform's
 * (feed_posts, written in the portal) and a devotee's (user_posts). Their ids
 * are UUIDs, so one id names a post of either kind, and likes, comments,
 * saves and images are keyed by it. `POSTS` below puts both in one shape.
 *
 * What a viewer may see is decided here, once:
 *   - a devotee's post, unless an admin removed it or it is waiting for review
 *     (its author still sees it while it waits);
 *   - a temple's post, only while it is live and only if the viewer follows
 *     the temple (the platform's posts are for everyone).
 */
import { randomUUID } from "node:crypto";
import { APP_NAME, SOCIAL, STORAGE } from "../../config/constants.js";
import { asUser, query } from "../../core/db.js";
import { AppError, badRequest, notFound } from "../../core/errors.js";
import { storage } from "../../providers/storage/index.js";
import { notify } from "./notifications.js";

type Localized = { en: string; or?: string; hi?: string };
export interface ImageInput { content_type: string; data_base64: string }

/** Both kinds of post in one shape. `$1` is the viewer (null when not signed in). */
const POSTS = `
  posts as (
    select p.id, 'devotee'::text as origin, p.user_id as author_user, null::text as author_temple, false as platform, p.temple_id,
           p.created_at as at, jsonb_build_object('en', p.body) as caption, null::jsonb as title, null::text as kind, p.category, p.hashtags,
           null::text as verse, null::text as attribution, null::date as event_date, null::text as darshan_id, null::timestamptz as expires_at, p.is_mock
    from user_posts p
    where p.removed_at is null
      and (p.user_id = $1 or (select count(*) from post_reports r where r.post_id = p.id and r.status = 'open') < ${SOCIAL.autoHideReports})
    union all
    select f.id, 'temple', null::uuid, f.temple_id, f.temple_id is null, f.temple_id,
           f.publish_at, f.body, f.title, f.kind,
           case f.kind when 'darshan' then 'darshan' when 'festival' then 'festivals' when 'shloka' then 'shlokas' else null end, f.hashtags,
           f.verse, f.source, f.event_date, f.darshan_id, f.expires_at, f.is_mock
    from feed_posts f
    where f.publish_at <= now() and (f.expires_at is null or f.expires_at > now())
      and (f.temple_id is null or f.temple_id in (select tf.temple_id from temple_follows tf where tf.user_id = $1))
  )`;

const SELECT = `
  select x.*, to_char(x.event_date, 'YYYY-MM-DD') as event_day,
    pr.display_name, pr.username, pr.avatar_path, pr.city_id as author_city,
    exists (select 1 from pandits pa where pa.user_id = x.author_user and pa.kyc_status = 'verified') as author_pandit,
    t.name as temple_name, t.city_id as temple_city,
    (select ph.path from temple_photos ph where ph.temple_id = t.id and ph.is_cover) as temple_cover,
    d.state as darshan_state,
    coalesce((select array_agg(i.path order by i.position) from post_images i where i.post_id = x.id), '{}') as image_paths,
    (select count(*) from post_likes l where l.post_id = x.id)::int as like_count,
    (select count(*) from post_comments c where c.post_id = x.id)::int as comment_count,
    exists (select 1 from post_likes l where l.post_id = x.id and l.user_id = $1) as liked,
    exists (select 1 from post_bookmarks b where b.post_id = x.id and b.user_id = $1) as bookmarked,
    (select jsonb_build_object('author_name', cp.display_name, 'body', c.body)
       from post_comments c join public_profiles cp on cp.user_id = c.user_id
      where c.post_id = x.id order by c.created_at desc limit 1) as top_comment,
    coalesce(x.author_user = $1, false) as mine
  from posts x
  left join public_profiles pr on pr.user_id = x.author_user
  left join temples t on t.id = x.temple_id
  left join darshan_schedules d on d.id = x.darshan_id
  where (x.origin = 'temple' or pr.user_id is not null)`;

interface Row {
  id: string; origin: "devotee" | "temple"; author_user: string | null; author_temple: string | null; platform: boolean; temple_id: string | null;
  at: Date; caption: Localized; title: Localized | null; kind: string | null; category: string | null; hashtags: string[];
  verse: string | null; attribution: string | null; event_day: string | null; darshan_id: string | null; darshan_state: string | null; expires_at: Date | null; is_mock: boolean;
  display_name: string | null; username: string | null; avatar_path: string | null; author_city: string | null; author_pandit: boolean;
  temple_name: Localized | null; temple_city: string | null; temple_cover: string | null;
  image_paths: string[]; like_count: number; comment_count: number; liked: boolean; bookmarked: boolean;
  top_comment: { author_name: string; body: string } | null; mine: boolean;
}

const avatar = (path: string | null) => (path ? storage.publicUrl(STORAGE.avatarBucket, path) : null);
const cover = (path: string | null) => (path ? storage.publicUrl(STORAGE.templeBucket, path) : null);

/** A post as it is sent to the app. The first block is common to both kinds; the rest keeps each kind's own fields. */
function show(r: Row) {
  const images = r.image_paths.map((path) => storage.publicUrl(STORAGE.postImageBucket, path));
  const author = r.origin === "devotee"
    ? { kind: "devotee" as const, id: r.author_user!, name: { en: r.display_name! }, display_name: r.display_name!, username: r.username, avatar_url: avatar(r.avatar_path), verified: r.author_pandit, city_id: r.author_city }
    : r.platform
      ? { kind: "platform" as const, id: "platform", name: APP_NAME, display_name: APP_NAME.en, username: null, avatar_url: null, verified: true, city_id: null }
      : { kind: "temple" as const, id: r.author_temple!, name: r.temple_name!, display_name: r.temple_name!.en, username: null, avatar_url: cover(r.temple_cover), verified: true, city_id: r.temple_city };
  return {
    type: r.origin, id: r.id, at: r.at, author, caption: r.caption, images, category: r.category, hashtags: r.hashtags,
    like_count: r.like_count, comment_count: r.comment_count, liked: r.liked, bookmarked: r.bookmarked, mine: r.mine, top_comment: r.top_comment,
    temple_id: r.temple_id, temple_name: r.temple_name, is_mock: r.is_mock,
    // A temple's post: its kind and what goes with it.
    kind: r.kind, title: r.title, verse: r.verse, source: r.attribution, event_date: r.event_day, darshan_id: r.darshan_id, darshan_state: r.darshan_state,
    publish_at: r.at, expires_at: r.expires_at,
    // A devotee's post: the plain text, and the first image under its old name.
    body: r.origin === "devotee" ? r.caption.en : r.caption, created_at: r.at, image_url: images[0] ?? null,
    // Used by ranking, never sent on its own.
    author_city: r.origin === "devotee" ? r.author_city : r.temple_city,
  };
}
export type Post = ReturnType<typeof show>;

/** Reads posts the viewer may see. `filter` is SQL over the `posts x` row; `$1` is the viewer and extra params start at `$2`. */
export async function readPosts(viewerId: string | undefined, filter: string, params: unknown[] = [], limit: number = SOCIAL.pageSize): Promise<Post[]> {
  const { rows } = await query<Row>(`with ${POSTS} ${SELECT} and (${filter}) order by x.at desc limit ${limit}`, [viewerId ?? null, ...params]);
  return rows.map(show);
}

/** The feed: the platform's and followed temples' posts with only the latest shloka, and the devotee's own posts and those of devotees they follow. */
export const feedPosts = (viewerId: string | undefined, limit?: number) => readPosts(viewerId, `
  (x.origin = 'temple' and (x.kind <> 'shloka' or x.id = (select s.id from posts s where s.kind = 'shloka' order by s.at desc limit 1)))
  or (x.origin = 'devotee' and (x.author_user = $1 or x.author_user in (select f.followee_id from user_follows f where f.follower_id = $1)))`, [], limit);

export const postsBy = (viewerId: string, userId: string) => readPosts(viewerId, "x.author_user = $2", [userId], SOCIAL.listSize);
export const postsOfTemple = (viewerId: string, templeId: string) => readPosts(viewerId, "x.author_temple = $2", [templeId], SOCIAL.listSize);
export const savedPosts = (viewerId: string) => readPosts(viewerId, "x.id in (select b.post_id from post_bookmarks b where b.user_id = $1)", [], SOCIAL.listSize);

/** One post, if the viewer may see it. */
export async function post(viewerId: string, postId: string): Promise<Post> {
  const found = (await readPosts(viewerId, "x.id::text = $2", [postId], 1))[0];
  if (!found) throw notFound("That post");
  return found;
}

// ---- Writing a devotee's post ----

/**
 * "#Lingaraj #morning_aarti" -> ["lingaraj", "morning_aarti"]. Letters of any
 * script count, with their marks: Odia and Devanagari write vowel signs and
 * conjuncts as marks, and a word cut at the first one is not that word.
 */
export const hashtagsIn = (text: string) =>
  [...new Set([...text.matchAll(/#([\p{L}\p{M}\p{N}_]+)/gu)].map((m) => m[1]!.toLowerCase()))].slice(0, SOCIAL.maxHashtags);

export function readImage(input: ImageInput) {
  const extension = STORAGE.proofTypes[input.content_type];
  if (!extension) throw badRequest("Each image must be a JPEG, PNG or WebP.");
  const bytes = Buffer.from(input.data_base64, "base64");
  if (bytes.length === 0 || bytes.length > STORAGE.proofMaxBytes) throw badRequest("An image is empty or too large.");
  return { bytes, extension, contentType: input.content_type };
}

/** Stores a post's images and records them in order. Used for devotee posts and for a temple's posts alike. */
export async function attachImages(postId: string, folder: string, images: ImageInput[]) {
  const files = images.map(readImage);
  for (const [position, file] of files.entries()) {
    const path = await storage.upload(STORAGE.postImageBucket, `${folder}/${randomUUID()}.${file.extension}`, file.bytes, file.contentType);
    await query("insert into post_images (post_id, position, path) values ($1, $2, $3)", [postId, position, path]);
  }
}

/** Removes a post's image files. Call before the post's rows are deleted, or with the paths read beforehand. */
export async function imagePaths(postIds: string[]) {
  return (await query<{ path: string }>("select path from post_images where post_id = any($1::uuid[])", [postIds])).rows.map((r) => r.path);
}
export const removeFiles = async (paths: string[]) => { for (const path of paths) await storage.remove(STORAGE.postImageBucket, path); };

export interface PostInput { body: string; images?: ImageInput[]; category?: string; temple_id?: string }

export async function createPost(userId: string, input: PostInput) {
  if (!(await query("select 1 from public_profiles where user_id = $1", [userId])).rowCount) {
    throw new AppError(409, "NO_PUBLIC_PROFILE", "Create your public profile before posting.");
  }
  const today = Number((await query<{ n: string }>("select count(*) as n from user_posts where user_id = $1 and created_at > now() - interval '1 day'", [userId])).rows[0]!.n);
  if (today >= SOCIAL.maxPostsPerDay) throw new AppError(429, "TOO_MANY_POSTS", "You have posted a lot today. Please try again tomorrow.");
  if (input.temple_id && !(await query("select 1 from temples where id = $1", [input.temple_id])).rowCount) throw badRequest("That temple is not known.");
  const images = input.images ?? [];
  images.forEach(readImage); // every image is checked before anything is stored

  const id = await asUser(userId, async (db) =>
    (await db.query<{ id: string }>(
      "insert into user_posts (user_id, body, category, temple_id, hashtags) values ($1, $2, $3, $4, $5) returning id",
      [userId, input.body, input.category ?? null, input.temple_id ?? null, hashtagsIn(input.body)])).rows[0]!.id);
  await attachImages(id, userId, images);
  return post(userId, id);
}

/** Deletes the devotee's own post and its images. Someone else's post is simply not found. */
export async function deletePost(userId: string, postId: string) {
  const mine = (await query<{ id: string }>("select id from user_posts where id::text = $1 and user_id = $2", [postId, userId])).rows[0];
  if (!mine) throw notFound("That post");
  const files = await imagePaths([mine.id]);
  await asUser(userId, (db) => db.query("delete from user_posts where id = $1 and user_id = $2", [mine.id, userId]));
  await removeFiles(files);
  return { ok: true };
}

// ---- Likes, comments and saves, on posts of either kind ----

/** The devotee who should hear about activity on a post: its author, for a devotee's post. Temple posts have no single person. */
const authorOf = (p: Post) => (p.author.kind === "devotee" ? p.author.id : null);

export async function setLiked(userId: string, postId: string, liked: boolean) {
  const target = await post(userId, postId);
  await asUser(userId, (db) => liked
    ? db.query("insert into post_likes (post_id, user_id) values ($1, $2) on conflict do nothing", [target.id, userId])
    : db.query("delete from post_likes where post_id = $1 and user_id = $2", [target.id, userId]));
  if (liked) await notify({ userId: authorOf(target), kind: "like", actorId: userId, postId: target.id });
  return post(userId, postId);
}

export async function setBookmarked(userId: string, postId: string, saved: boolean) {
  const target = await post(userId, postId);
  await asUser(userId, (db) => saved
    ? db.query("insert into post_bookmarks (post_id, user_id) values ($1, $2) on conflict do nothing", [target.id, userId])
    : db.query("delete from post_bookmarks where post_id = $1 and user_id = $2", [target.id, userId]));
  return post(userId, postId);
}

const PERSON = "pr.user_id as id, pr.display_name, pr.username, pr.avatar_path";
const showPerson = ({ avatar_path, ...person }: { avatar_path: string | null; [key: string]: unknown }) => ({ ...person, avatar_url: avatar(avatar_path) });

/** The devotees who liked a post, newest first. */
export async function likers(viewerId: string, postId: string) {
  const target = await post(viewerId, postId);
  return (await query<{ avatar_path: string | null }>(
    `select ${PERSON}, exists (select 1 from user_follows f where f.follower_id = $2 and f.followee_id = pr.user_id) as is_following, (pr.user_id = $2) as is_me
     from post_likes l join public_profiles pr on pr.user_id = l.user_id where l.post_id = $1 order by l.created_at desc limit ${SOCIAL.listSize}`,
    [target.id, viewerId])).rows.map(showPerson);
}

const COMMENT = `c.id, c.body, c.created_at, (c.user_id = $2) as mine, jsonb_build_object('id', pr.user_id, 'display_name', pr.display_name, 'username', pr.username, 'avatar_path', pr.avatar_path) as author`;
type CommentRow = { author: { avatar_path: string | null; [key: string]: unknown }; [key: string]: unknown };
const showComment = ({ author: { avatar_path, ...author }, ...comment }: CommentRow) => ({ ...comment, author: { ...author, avatar_url: avatar(avatar_path) } });

/** A post's comments, oldest first, as a conversation reads. */
export async function comments(viewerId: string, postId: string) {
  const target = await post(viewerId, postId);
  return (await query<CommentRow>(
    `select ${COMMENT} from post_comments c join public_profiles pr on pr.user_id = c.user_id
     where c.post_id = $1 order by c.created_at limit ${SOCIAL.listSize}`, [target.id, viewerId])).rows.map(showComment);
}

/** Adds a comment. Like a post, a comment is shown under the devotee's public name, so it needs a public profile. */
export async function addComment(userId: string, postId: string, body: string) {
  const target = await post(userId, postId);
  if (!(await query("select 1 from public_profiles where user_id = $1", [userId])).rowCount) {
    throw new AppError(409, "NO_PUBLIC_PROFILE", "Create your public profile before commenting.");
  }
  const id = await asUser(userId, async (db) =>
    (await db.query<{ id: string }>("insert into post_comments (post_id, user_id, body) values ($1, $2, $3) returning id", [target.id, userId, body])).rows[0]!.id);
  await notify({ userId: authorOf(target), kind: "comment", actorId: userId, postId: target.id });
  return showComment((await query<CommentRow>(
    `select ${COMMENT} from post_comments c join public_profiles pr on pr.user_id = c.user_id where c.id = $1`, [id, userId])).rows[0]!);
}

/** Deletes the devotee's own comment. */
export async function deleteComment(userId: string, commentId: string) {
  const gone = await asUser(userId, async (db) => (await db.query("delete from post_comments where id::text = $1 and user_id = $2", [commentId, userId])).rowCount);
  if (!gone) throw notFound("That comment");
  return { ok: true };
}
