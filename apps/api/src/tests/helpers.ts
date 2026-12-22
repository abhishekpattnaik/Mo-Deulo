/**
 * Shared set-up for the tests. They run inside the API container against the
 * live development stack: the real API over HTTP, the real database and
 * Redis, and Supabase Auth for sign-in. Everything a test creates is removed
 * when its file finishes.
 */
import { randomUUID } from "node:crypto";
import { STORAGE } from "../config/constants.js";
import { env } from "../config/env.js";
import { pool } from "../core/db.js";

const API = `http://127.0.0.1:${env.API_PORT}/v1`;
const AUTH = env.SUPABASE_AUTH_URL;
const ANON_KEY = process.env.SUPABASE_ANON_KEY ?? "";
const adminHeaders = { "content-type": "application/json", apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };

/**
 * Marks everything a test file creates. Each file (its own process) gets its
 * own marker, so files running side by side only ever clean up their own
 * data. The shared "TEST-SUITE" prefix lets a failed run be cleaned up by hand.
 */
export const TEST = `TEST-SUITE-${randomUUID().slice(0, 8)}`;
const startedAt = new Date();

export interface Reply<T = any> { status: number; body: T }

/** Calls the API. `token` signs the request as that person. */
export async function api<T = any>(method: string, path: string, options: { token?: string; body?: unknown } = {}): Promise<Reply<T>> {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(options.body !== undefined ? { "content-type": "application/json" } : {}),
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  return { status: response.status, body: (await response.json().catch(() => null)) as T };
}

async function signIn(email: string, password: string): Promise<string> {
  const response = await fetch(`${AUTH}/token?grant_type=password`, {
    method: "POST", headers: { "content-type": "application/json", apikey: ANON_KEY }, body: JSON.stringify({ email, password }),
  });
  const body = (await response.json()) as { access_token?: string };
  if (!body.access_token) throw new Error(`Could not sign in as ${email} (${response.status}).`);
  return body.access_token;
}

const created: string[] = [];
const slots: string[] = [];

/** A fresh devotee account, removed when the test file finishes. */
export async function devotee(): Promise<{ id: string; token: string }> {
  const email = `${TEST.toLowerCase()}-${randomUUID()}@modeula.test`;
  const password = randomUUID();
  const response = await fetch(`${AUTH}/admin/users`, { method: "POST", headers: adminHeaders, body: JSON.stringify({ email, password, email_confirm: true }) });
  const user = (await response.json()) as { id?: string };
  if (!user.id) throw new Error(`Could not create a test devotee (${response.status}).`);
  created.push(user.id);
  return { id: user.id, token: await signIn(email, password) };
}

/** Makes a devotee follow (or unfollow) a temple. */
export const follow = (token: string, templeId: string, following = true) =>
  api(following ? "PUT" : "DELETE", `/temples/${templeId}/follow`, { token });

/** Signs in as one of the sample staff accounts created with the sample data. */
export function staff(who: "admin" | "trust.lingaraj" | "trust.chandi"): Promise<string> {
  if (!env.DEV_STAFF_PASSWORD) throw new Error("DEV_STAFF_PASSWORD is not set, so the sample staff accounts do not exist.");
  return signIn(`${who}@modeula.example`, env.DEV_STAFF_PASSWORD);
}

/** Removes what the tests created and closes the database connection. Call from `after()` in every test file. */
export async function cleanUp() {
  await pool.query("delete from temple_ritual_schedules where title ->> 'en' like $1", [`${TEST}%`]);
  const templeImages = await pool.query<{ path: string }>(
    "select i.path from post_images i join feed_posts f on f.id = i.post_id where f.title ->> 'en' like $1", [`${TEST}%`]);
  for (const { path } of templeImages.rows) await fetch(`${env.SUPABASE_STORAGE_URL}/object/${STORAGE.postImageBucket}/${path}`, { method: "DELETE", headers: { authorization: adminHeaders.authorization } });
  await pool.query("delete from feed_posts where title ->> 'en' like $1", [`${TEST}%`]);
  // A test that puts a temple live tells its real followers too; that is taken back.
  await pool.query("delete from social_notifications where kind = 'temple_live' and created_at >= $1", [startedAt]);
  // Bookings first, for every test devotee, then the accounts: an account may be a pandit named on another's booking.
  for (const id of created) {
    // Proof photos the tests uploaded are removed from storage too.
    const proofs = await pool.query<{ path: string }>(
      "select e.proof_media_url as path from fulfilment_events e join bookings b on b.id = e.booking_id where b.user_id = $1 and e.proof_media_url is not null", [id]);
    for (const { path } of proofs.rows) {
      await fetch(`${env.SUPABASE_STORAGE_URL}/object/${STORAGE.proofBucket}/${path}`, { method: "DELETE", headers: { authorization: adminHeaders.authorization } });
    }
    await pool.query("delete from fulfilment_events where booking_id in (select id from bookings where user_id = $1)", [id]);
    await pool.query("delete from payments where booking_id in (select id from bookings where user_id = $1)", [id]);
    await pool.query("delete from bookings where user_id = $1", [id]);
  }
  for (const id of created) {
    // Avatars and post images the tests uploaded are removed from storage too.
    const avatars = await pool.query<{ path: string }>("select avatar_path as path from public_profiles where user_id = $1 and avatar_path is not null", [id]);
    const images = await pool.query<{ path: string }>("select i.path from post_images i join user_posts p on p.id = i.post_id where p.user_id = $1", [id]);
    for (const [bucket, rows] of [[STORAGE.avatarBucket, avatars.rows], [STORAGE.postImageBucket, images.rows]] as const) {
      for (const { path } of rows) await fetch(`${env.SUPABASE_STORAGE_URL}/object/${bucket}/${path}`, { method: "DELETE", headers: { authorization: adminHeaders.authorization } });
    }
    await pool.query("delete from users where id = $1", [id]);
    await fetch(`${AUTH}/admin/users/${id}`, { method: "DELETE", headers: adminHeaders });
  }
  // Only this file's own slots: test files run side by side and must not remove each other's.
  await pool.query("delete from seva_slots where id = any($1::uuid[])", [slots]);
  await pool.end();
}

/** A bookable slot with room for exactly one booking, far enough ahead not to collide with the sample slots. */
export async function oneSeatSlot(sevaId: string): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    "insert into seva_slots (seva_id, starts_at, capacity) values ($1, now() + interval '301 days' + make_interval(secs => (random() * 80000)::int), 1) returning id",
    [sevaId]);
  slots.push(rows[0]!.id);
  return rows[0]!.id;
}
