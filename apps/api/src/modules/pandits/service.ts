/**
 * Pandits. A pandit is a person with an account who keeps a profile and asks
 * temples to list them; each temple's trust approves or rejects the request.
 * A temple's "available pandits" are the ones it has approved.
 */
import { randomUUID } from "node:crypto";
import { query } from "../../core/db.js";
import { AppError, notFound } from "../../core/errors.js";
import { notify } from "../social/notifications.js";

type Localized = { en: string; or?: string; hi?: string };
export interface PanditInput { name: Localized; speciality: Localized; years_experience: number; languages: string[]; bio?: Localized }

const PROFILE = "p.id, p.name, p.speciality, p.years_experience, p.languages, p.bio, p.kyc_status";
const APPROVED = "join pandit_temple_requests r on r.pandit_id = p.id and r.status = 'approved'";

/** The pandits a temple has approved: its "available pandits". */
export const templePandits = async (templeId: string) =>
  (await query(`select ${PROFILE} from pandits p ${APPROVED} where r.temple_id = $1 order by r.decided_at, p.id`, [templeId])).rows;

/** Every approved pandit with the temple they serve, one row per temple: what the booking screens and the worklist need. */
export const affiliations = async () =>
  (await query(`select p.id, r.temple_id, p.name, p.speciality, p.years_experience, p.languages from pandits p ${APPROVED} order by p.id`)).rows;

/** True when the temple has approved this pandit. Used before a booking is assigned to them. */
export const servesTemple = async (panditId: string | undefined, templeId: string) =>
  (await query("select 1 from pandit_temple_requests where pandit_id = $1 and temple_id = $2 and status = 'approved'", [panditId, templeId])).rowCount === 1;

// ---- The pandit's own side ----

const requestsOf = async (panditId: string) =>
  (await query("select id, temple_id, status, message, created_at, decided_at from pandit_temple_requests where pandit_id = $1 order by created_at", [panditId])).rows;

/** The signed-in person's pandit profile and their requests, or a null profile if they have not made one. */
export async function myPandit(userId: string) {
  const profile = (await query<{ id: string }>(`select ${PROFILE} from pandits p where p.user_id = $1`, [userId])).rows[0] ?? null;
  return { profile, requests: profile ? await requestsOf(profile.id) : [] };
}

/** Creates or updates the signed-in person's pandit profile. A new profile is marked verified until a real identity check exists. */
export async function saveMyPandit(userId: string, input: PanditInput) {
  await query(
    `insert into pandits (id, user_id, name, speciality, years_experience, languages, bio)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (user_id) do update set name = excluded.name, speciality = excluded.speciality,
       years_experience = excluded.years_experience, languages = excluded.languages, bio = excluded.bio`,
    [`pandit-${randomUUID()}`, userId, JSON.stringify(input.name), JSON.stringify(input.speciality), input.years_experience, input.languages, input.bio ? JSON.stringify(input.bio) : null],
  );
  return myPandit(userId);
}

async function myPanditId(userId: string): Promise<string> {
  const row = (await query<{ id: string }>("select id from pandits where user_id = $1", [userId])).rows[0];
  if (!row) throw new AppError(409, "NO_PANDIT_PROFILE", "Create your pandit profile first.");
  return row.id;
}

/** Asks a temple to list the pandit. A request that was rejected may be sent again. */
export async function requestTemple(userId: string, templeId: string, message?: string) {
  const panditId = await myPanditId(userId);
  if (!(await query("select 1 from temples where id = $1", [templeId])).rowCount) throw notFound("That temple");
  const { rowCount } = await query(
    `insert into pandit_temple_requests (pandit_id, temple_id, message) values ($1, $2, $3)
     on conflict (pandit_id, temple_id) do update set status = 'pending', message = excluded.message, decided_by = null, decided_at = null, created_at = now()
       where pandit_temple_requests.status = 'rejected'`,
    [panditId, templeId, message ?? null],
  );
  if (!rowCount) throw new AppError(409, "ALREADY_REQUESTED", "You have already asked this temple, or it already lists you.");
  return myPandit(userId);
}

/** Withdraws a request, or leaves a temple that had approved it. */
export async function withdrawRequest(userId: string, requestId: string) {
  const panditId = await myPanditId(userId);
  const { rowCount } = await query("delete from pandit_temple_requests where id::text = $1 and pandit_id = $2", [requestId, panditId]);
  if (!rowCount) throw notFound("That request");
  return myPandit(userId);
}

// ---- The trust's side ----

/** Every request made to a temple, newest first, each with the pandit's profile. */
export const requestsFor = async (templeId: string) =>
  (await query(
    `select r.id, r.temple_id, r.status, r.message, r.created_at, r.decided_at, jsonb_build_object(
       'id', p.id, 'name', p.name, 'speciality', p.speciality, 'years_experience', p.years_experience,
       'languages', p.languages, 'bio', p.bio, 'kyc_status', p.kyc_status) as pandit
     from pandit_temple_requests r join pandits p on p.id = r.pandit_id
     where r.temple_id = $1 order by (r.status = 'pending') desc, r.created_at desc`, [templeId])).rows;

/** The temple a request was made to, so the caller's access can be checked before deciding it. */
export async function requestTempleOf(requestId: string): Promise<string> {
  const row = (await query<{ temple_id: string }>("select temple_id from pandit_temple_requests where id::text = $1", [requestId])).rows[0];
  if (!row) throw notFound("That request");
  return row.temple_id;
}

/** Approves or rejects a request. An approved pandit can later be removed by rejecting. */
export async function decideRequest(requestId: string, status: "approved" | "rejected", actorId: string) {
  const templeId = await requestTempleOf(requestId);
  await query("update pandit_temple_requests set status = $2, decided_by = $3, decided_at = now() where id::text = $1", [requestId, status, actorId]);
  // The pandit hears of the decision in their activity.
  const pandit = (await query<{ user_id: string | null }>(
    "select p.user_id from pandit_temple_requests r join pandits p on p.id = r.pandit_id where r.id::text = $1", [requestId])).rows[0];
  await notify({ userId: pandit?.user_id ?? null, kind: status === "approved" ? "pandit_approved" : "pandit_rejected", actorId, templeId });
  return requestsFor(templeId);
}
