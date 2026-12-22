import { randomUUID } from "node:crypto";
import { STORAGE } from "../../config/constants.js";
import { tx, query } from "../../core/db.js";
import { AppError, badRequest, notFound } from "../../core/errors.js";
import { storage } from "../../providers/storage/index.js";

type Fulfilment = "awaiting_trust" | "accepted" | "assigned_to_pandit" | "completed" | "missed";
export type StaffAction = "accept" | "assign" | "unassign" | "complete" | "miss";

/** The ritual track (docs/01 section 5): which status each action may start from, and where it leads. */
const TRANSITIONS: Record<StaffAction, { from: Fulfilment[]; to: Fulfilment }> = {
  accept: { from: ["awaiting_trust"], to: "accepted" },
  assign: { from: ["accepted", "assigned_to_pandit"], to: "assigned_to_pandit" },
  unassign: { from: ["assigned_to_pandit"], to: "accepted" },
  complete: { from: ["assigned_to_pandit"], to: "completed" },
  miss: { from: ["assigned_to_pandit"], to: "missed" },
};

const WORKLIST_COLUMNS = `
  b.id as booking_id, b.temple_id, b.slot_at, s.name as seva, b.devotee_name, b.gotra, b.address,
  b.amount_paise, b.fulfilment_status, b.pandit_id,
  exists (select 1 from fulfilment_events e where e.booking_id = b.id and e.proof_media_url is not null) as has_proof`;

/** Paid bookings for one temple on one India-time day. Only PAID bookings reach a worklist. */
export const worklist = async (templeId: string, day: string) =>
  (await query(
    `select ${WORKLIST_COLUMNS} from bookings b join seva_offerings s on s.id = b.seva_id
     where b.temple_id = $1 and b.payment_status = 'paid'
       and (b.slot_at at time zone 'Asia/Kolkata')::date = $2::date
     order by b.slot_at, b.created_at`,
    [templeId, day])).rows;

/** The temple a booking belongs to, so the caller's access can be checked before changing it. */
export async function bookingTemple(bookingId: string): Promise<string> {
  const row = (await query<{ temple_id: string }>("select temple_id from bookings where id = $1", [bookingId])).rows[0];
  if (!row) throw notFound("That booking");
  return row.temple_id;
}

/**
 * Moves a booking along the ritual track and records who did it. Completing
 * a ritual stamps the verified time and the pandit's name: this is the
 * fulfilment proof the devotee sees.
 */
export async function transition(bookingId: string, action: StaffAction, actorId: string, panditId?: string) {
  const rule = TRANSITIONS[action];
  return tx(async (client) => {
    const booking = (await client.query<{ temple_id: string; payment_status: string; fulfilment_status: Fulfilment | null; pandit_id: string | null }>(
      "select temple_id, payment_status, fulfilment_status, pandit_id from bookings where id = $1 for update", [bookingId])).rows[0];
    if (!booking) throw notFound("That booking");
    if (booking.payment_status !== "paid") throw new AppError(409, "NOT_PAID", "Only paid bookings can be worked on.");
    if (!booking.fulfilment_status || !rule.from.includes(booking.fulfilment_status)) {
      throw new AppError(409, "INVALID_TRANSITION", `A booking that is "${booking.fulfilment_status}" cannot be changed with "${action}".`);
    }

    let assigned = booking.pandit_id;
    if (action === "assign") {
      // Only a pandit the temple has approved may be given its bookings.
      const pandit = (await client.query(
        "select 1 from pandit_temple_requests where pandit_id = $1 and temple_id = $2 and status = 'approved'", [panditId, booking.temple_id])).rows[0];
      if (!pandit) throw new AppError(400, "BAD_PANDIT", "That pandit does not serve this temple.");
      assigned = panditId!;
    }
    if (action === "unassign") assigned = null;

    await client.query("update bookings set fulfilment_status = $2, pandit_id = $3 where id = $1", [bookingId, rule.to, assigned]);
    const panditName = assigned
      ? (await client.query<{ name: string }>("select name ->> 'en' as name from pandits where id = $1", [assigned])).rows[0]?.name ?? null
      : null;
    await client.query(
      `insert into fulfilment_events (booking_id, status, actor_id, note, verified_at, pandit_name)
       values ($1, $2, $3, $4, $5, $6)`,
      [bookingId, rule.to, actorId, action, action === "complete" ? new Date() : null, panditName],
    );
    return (await client.query(
      `select ${WORKLIST_COLUMNS} from bookings b join seva_offerings s on s.id = b.seva_id where b.id = $1`, [bookingId])).rows[0];
  });
}

/**
 * Attaches a photo to a completed ritual as its proof. The photo goes to a
 * private storage bucket and its path is recorded on the completion event;
 * the devotee is given a short-lived link when they open the booking.
 */
export async function attachProof(bookingId: string, contentType: string, dataBase64: string) {
  const extension = STORAGE.proofTypes[contentType];
  if (!extension) throw badRequest("The photo must be a JPEG, PNG or WebP image.");
  const bytes = Buffer.from(dataBase64, "base64");
  if (bytes.length === 0 || bytes.length > STORAGE.proofMaxBytes) throw badRequest("The photo is empty or too large.");

  const event = (await query<{ id: string }>(
    "select id from fulfilment_events where booking_id = $1 and verified_at is not null order by created_at desc limit 1", [bookingId])).rows[0];
  if (!event) throw new AppError(409, "NOT_COMPLETED", "Mark the ritual completed before adding its photo.");

  const path = await storage.upload(STORAGE.proofBucket, `${bookingId}/${randomUUID()}.${extension}`, bytes, contentType);
  await query("update fulfilment_events set proof_media_url = $2 where id = $1", [event.id, path]);
  return (await query(`select ${WORKLIST_COLUMNS} from bookings b join seva_offerings s on s.id = b.seva_id where b.id = $1`, [bookingId])).rows[0];
}

export const streams = async () =>
  (await query(
    `select y.id, y.temple_id, y.channel_id, y.channel_title, y.embeddable, y.status, y.approved_at
     from youtube_sources y order by (y.status = 'pending') desc, y.channel_title`)).rows;

export async function decideStream(id: string, status: "approved" | "rejected", actorId: string) {
  const row = (await query(
    `update youtube_sources set status = $2, approved_by = $3, approved_at = now() where id = $1
     returning id, temple_id, channel_id, channel_title, embeddable, status, approved_at`,
    [id, status, actorId])).rows[0];
  if (!row) throw notFound("That channel");
  return row;
}

/** Bookings whose payment is waiting to be refunded. */
export const reconciliation = async () =>
  (await query(
    `select b.id as booking_id, b.temple_id, s.name as seva, b.amount_paise, b.payment_status, b.created_at as raised_at,
            case when b.fulfilment_status = 'missed' then 'Ritual missed' else 'Payment arrived after the slot hold ended' end as reason
     from bookings b join seva_offerings s on s.id = b.seva_id
     where b.payment_status = 'refund_pending' order by b.created_at`)).rows;

/** Records that a refund was made. Moving the money itself is part of real payments (deferred). */
export async function markRefunded(bookingId: string, actorId: string) {
  return tx(async (client) => {
    const row = (await client.query<{ payment_status: string }>("select payment_status from bookings where id = $1 for update", [bookingId])).rows[0];
    if (!row) throw notFound("That booking");
    if (row.payment_status !== "refund_pending") throw new AppError(409, "INVALID_TRANSITION", "This booking is not waiting for a refund.");
    await client.query("update bookings set payment_status = 'refunded' where id = $1", [bookingId]);
    await client.query("update payments set status = 'refunded' where booking_id = $1", [bookingId]);
    await client.query("insert into fulfilment_events (booking_id, status, actor_id, note) values ($1, 'refunded', $2, 'Marked refunded in the portal')", [bookingId, actorId]);
    return { booking_id: bookingId, payment_status: "refunded" };
  });
}
