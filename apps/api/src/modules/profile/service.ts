/**
 * A devotee's own data on the server. Every query runs as the devotee, so
 * row-level security guarantees nobody reads or changes another person's.
 *
 * The profile and the family vault hold birth and family details. They are
 * stored only when the devotee has agreed, the moment of agreement is
 * recorded, and they are erased when the devotee withdraws.
 */
import { asUser } from "../../core/db.js";

export interface FamilyMember { id: string; name: string; gotra?: string; rashi?: string; birthday?: string }
export interface ProfileInput { dob?: string; birth_time?: string; birth_place?: string; family: FamilyMember[] }

/** The saved profile, or null when the devotee has not agreed to store one. */
export const getProfile = (userId: string) =>
  asUser(userId, async (db) => {
    const profile = (await db.query(
      `select to_char(dob, 'YYYY-MM-DD') as dob, to_char(birth_time, 'HH24:MI') as birth_time, birth_place, consent_at, updated_at
       from user_profiles where user_id = $1`, [userId])).rows[0];
    if (!profile) return null;
    const family = (await db.query(
      `select client_id as id, name, gotra, rashi, to_char(birthday, 'YYYY-MM-DD') as birthday
       from family_members where user_id = $1 order by created_at`, [userId])).rows;
    return { ...profile, family };
  });

/** Stores the profile and replaces the family vault with what the phone holds. The first save records the consent. */
export async function saveProfile(userId: string, input: ProfileInput) {
  await asUser(userId, async (db) => {
    await db.query(
      `insert into user_profiles (user_id, dob, birth_time, birth_place, consent_at)
       values ($1, $2, $3, $4, now())
       on conflict (user_id) do update set dob = excluded.dob, birth_time = excluded.birth_time, birth_place = excluded.birth_place, updated_at = now()`,
      [userId, input.dob ?? null, input.birth_time ?? null, input.birth_place ?? null],
    );
    await db.query("delete from family_members where user_id = $1 and client_id <> all($2::text[])", [userId, input.family.map((m) => m.id)]);
    for (const m of input.family) {
      await db.query(
        `insert into family_members (user_id, client_id, name, gotra, rashi, birthday) values ($1, $2, $3, $4, $5, $6)
         on conflict (user_id, client_id) do update set name = excluded.name, gotra = excluded.gotra, rashi = excluded.rashi, birthday = excluded.birthday`,
        [userId, m.id, m.name, m.gotra ?? null, m.rashi ?? null, m.birthday ?? null],
      );
    }
  });
  return getProfile(userId);
}

/** Erases the profile and the family vault: what withdrawing consent means. Past bookings keep their own sankalp snapshot. */
export const eraseProfile = (userId: string) =>
  asUser(userId, async (db) => {
    await db.query("delete from family_members where user_id = $1", [userId]);
    await db.query("delete from user_profiles where user_id = $1", [userId]);
    return { ok: true };
  });

const days = (userId: string) =>
  asUser(userId, async (db) =>
    (await db.query<{ day: string }>("select to_char(date, 'YYYY-MM-DD') as day from routine_log where user_id = $1 order by date", [userId])).rows.map((r) => r.day));

/** The days on which the devotee did their morning darshan. */
export const getRoutine = async (userId: string) => ({ days: await days(userId) });

/** Adds days to the log. Days are only ever added, so a phone and the server merge without losing a streak. */
export async function addRoutineDays(userId: string, add: string[]) {
  await asUser(userId, (db) =>
    db.query("insert into routine_log (user_id, date) select $1::uuid, unnest($2::date[]) on conflict do nothing", [userId, add]));
  return getRoutine(userId);
}

const bookmarks = (userId: string) =>
  asUser(userId, async (db) =>
    (await db.query<{ bookmark: string }>("select bookmark from user_library_bookmarks where user_id = $1 order by created_at", [userId])).rows.map((r) => r.bookmark));

export const getBookmarks = async (userId: string) => ({ bookmarks: await bookmarks(userId) });

/** Replaces the saved bookmarks with the phone's list. */
export async function saveBookmarks(userId: string, list: string[]) {
  await asUser(userId, async (db) => {
    await db.query("delete from user_library_bookmarks where user_id = $1 and bookmark <> all($2::text[])", [userId, list]);
    await db.query("insert into user_library_bookmarks (user_id, bookmark) select $1::uuid, unnest($2::text[]) on conflict do nothing", [userId, list]);
  });
  return getBookmarks(userId);
}
