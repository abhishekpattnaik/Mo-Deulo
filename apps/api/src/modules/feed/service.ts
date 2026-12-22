/**
 * The feed on the Today screen. Posts come from temple trusts and platform
 * admins through the portal; devotees only read.
 */
import { FEED } from "../../config/constants.js";
import { query } from "../../core/db.js";
import { badRequest, notFound } from "../../core/errors.js";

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
}

const COLUMNS = `
  p.id, p.temple_id, p.kind, p.title, p.body, p.verse, p.source, to_char(p.event_date, 'YYYY-MM-DD') as event_date,
  p.darshan_id, d.state as darshan_state, p.publish_at, p.expires_at, p.is_mock`;
const FROM = "from feed_posts p left join darshan_schedules d on d.id = p.darshan_id";
const LIVE = "p.publish_at <= now() and (p.expires_at is null or p.expires_at > now())";

/**
 * What a devotee sees: live posts from the platform, and from the temples
 * they follow, newest first. Someone who is not signed in or follows no
 * temple sees the platform's posts only. Only the latest shloka is included,
 * so the feed carries one "shloka of the day" and not a pile of old ones.
 */
export const feedFor = async (userId?: string) =>
  (await query(
    `select ${COLUMNS} ${FROM}
     where ${LIVE}
       and (p.temple_id is null or p.temple_id in (select f.temple_id from temple_follows f where f.user_id = $1::uuid))
       and (p.kind <> 'shloka' or p.id = (
         select s.id from feed_posts s where s.kind = 'shloka' and s.publish_at <= now() and (s.expires_at is null or s.expires_at > now())
         order by s.publish_at desc limit 1))
     order by p.publish_at desc
     limit $2`,
    [userId ?? null, FEED.pageSize])).rows;

/** Everything posted for one temple (or for the platform when `templeId` is null), including scheduled and expired posts. */
export const staffList = async (templeId: string | null) =>
  (await query(
    `select ${COLUMNS} ${FROM} where p.temple_id is not distinct from $1 order by p.publish_at desc limit $2`,
    [templeId, FEED.staffPageSize])).rows;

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
];

const one = async (id: string) => (await query(`select ${COLUMNS} ${FROM} where p.id = $1`, [id])).rows[0];

export async function createPost(templeId: string | null, input: FeedInput, actorId: string) {
  await checkDarshan(templeId, input);
  const { rows } = await query<{ id: string }>(
    `insert into feed_posts (temple_id, kind, title, body, verse, source, event_date, darshan_id, publish_at, expires_at, created_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, coalesce($9::timestamptz, now()), $10, $11) returning id`,
    [templeId, ...values(input), actorId],
  );
  return one(rows[0]!.id);
}

/** Saving a post makes it the staff's own: one that began as a sample stops being marked as one. */
export async function updatePost(id: string, input: FeedInput) {
  await checkDarshan(await postTemple(id), input);
  await query(
    `update feed_posts set kind = $2, title = $3, body = $4, verse = $5, source = $6, event_date = $7, darshan_id = $8,
       publish_at = coalesce($9::timestamptz, publish_at), expires_at = $10, is_mock = false, updated_at = now()
     where id::text = $1`,
    [id, ...values(input)],
  );
  return one(id);
}

export async function deletePost(id: string) {
  const { rowCount } = await query("delete from feed_posts where id::text = $1", [id]);
  if (!rowCount) throw notFound("That post");
  return { ok: true };
}
