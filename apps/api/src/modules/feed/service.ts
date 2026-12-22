/**
 * A temple's or the platform's posts, written in the portal. How posts of
 * every kind are read for the app is in modules/social/posts.ts.
 */
import { FEED, STORAGE } from "../../config/constants.js";
import { query } from "../../core/db.js";
import { badRequest, notFound } from "../../core/errors.js";
import { storage } from "../../providers/storage/index.js";
import { attachImages, hashtagsIn, imagePaths, readImage, removeFiles, type ImageInput } from "../social/posts.js";

type Localized = { en: string; or?: string; hi?: string };
export type FeedKind = "announcement" | "festival" | "shloka" | "darshan";

export interface FeedInput {
  kind: FeedKind;
  title: Localized;
  body: Localized;
  verse?: string;
  source?: string;
  event_date?: string;
  darshan_id?: string;
  /** ISO timestamps. A post with no publish time goes live at once. */
  publish_at?: string;
  expires_at?: string;
  /** Up to five photos. On an update, sending this replaces the photos; leaving it out keeps them. */
  images?: ImageInput[];
}

const COLUMNS = `
  p.id, p.temple_id, p.kind, p.title, p.body, p.verse, p.source, to_char(p.event_date, 'YYYY-MM-DD') as event_date,
  p.darshan_id, d.state as darshan_state, p.publish_at, p.expires_at, p.is_mock,
  coalesce((select array_agg(i.path order by i.position) from post_images i where i.post_id = p.id), '{}') as image_paths`;
interface StaffRow { image_paths: string[]; [key: string]: unknown }
const withImages = ({ image_paths, ...post }: StaffRow) => ({ ...post, images: image_paths.map((path) => storage.publicUrl(STORAGE.postImageBucket, path)) });
const FROM = "from feed_posts p left join darshan_schedules d on d.id = p.darshan_id";
const LIVE = "p.publish_at <= now() and (p.expires_at is null or p.expires_at > now())";

/** Everything posted for one temple (or for the platform when `templeId` is null), including scheduled and expired posts. */
export const staffList = async (templeId: string | null) =>
  (await query<StaffRow>(
    `select ${COLUMNS} ${FROM} where p.temple_id is not distinct from $1 order by p.publish_at desc limit $2`,
    [templeId, FEED.staffPageSize])).rows.map(withImages);

/** The temple a post belongs to (null for a platform post), so the caller's access can be checked before changing it. */
export async function postTemple(id: string): Promise<string | null> {
  const row = (await query<{ temple_id: string | null }>("select temple_id from feed_posts where id::text = $1", [id])).rows[0];
  if (!row) throw notFound("That post");
  return row.temple_id;
}

/** A darshan highlight must point at a darshan of the same temple. */
async function checkDarshan(templeId: string | null, input: FeedInput) {
  if (!input.darshan_id) return;
  const ok = (await query("select 1 from darshan_schedules where id = $1 and temple_id = $2", [input.darshan_id, templeId])).rows[0];
  if (!ok) throw badRequest("That darshan does not belong to this temple.");
}

const values = (input: FeedInput) => [
  input.kind, JSON.stringify(input.title), JSON.stringify(input.body), input.verse ?? null, input.source ?? null,
  input.event_date ?? null, input.darshan_id ?? null, input.publish_at ?? null, input.expires_at ?? null,
  // Hashtags are taken from the title and text in every language, so a post is found by any of them.
  hashtagsIn([input.title, input.body].flatMap((t) => Object.values(t)).join(" ")),
];

const one = async (id: string) => withImages((await query<StaffRow>(`select ${COLUMNS} ${FROM} where p.id = $1`, [id])).rows[0]!);

/** Replaces a temple post's photos. */
async function setImages(postId: string, folder: string, images: ImageInput[]) {
  images.forEach(readImage);
  const old = await imagePaths([postId]);
  await query("delete from post_images where post_id = $1", [postId]);
  await removeFiles(old);
  await attachImages(postId, folder, images);
}

export async function createPost(templeId: string | null, input: FeedInput, actorId: string) {
  await checkDarshan(templeId, input);
  const { rows } = await query<{ id: string }>(
    `insert into feed_posts (temple_id, kind, title, body, verse, source, event_date, darshan_id, publish_at, expires_at, hashtags, created_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, coalesce($9::timestamptz, now()), $10, $11, $12) returning id`,
    [templeId, ...values(input), actorId],
  );
  if (input.images?.length) await setImages(rows[0]!.id, templeId ?? "platform", input.images);
  return one(rows[0]!.id);
}

/** Saving a post makes it the staff's own: one that began as a sample stops being marked as one. */
export async function updatePost(id: string, input: FeedInput) {
  await checkDarshan(await postTemple(id), input);
  await query(
    `update feed_posts set kind = $2, title = $3, body = $4, verse = $5, source = $6, event_date = $7, darshan_id = $8,
       publish_at = coalesce($9::timestamptz, publish_at), expires_at = $10, hashtags = $11, is_mock = false, updated_at = now()
     where id::text = $1`,
    [id, ...values(input)],
  );
  if (input.images) await setImages(id, (await postTemple(id)) ?? "platform", input.images);
  return one(id);
}

export async function deletePost(id: string) {
  const target = (await query<{ id: string }>("select id from feed_posts where id::text = $1", [id])).rows[0];
  if (!target) throw notFound("That post");
  const files = await imagePaths([target.id]);
  await query("delete from feed_posts where id = $1", [target.id]);
  await removeFiles(files);
  return { ok: true };
}
