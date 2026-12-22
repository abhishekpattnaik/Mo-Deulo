import { randomBytes } from "node:crypto";
import type pg from "pg";
import { BOOKING, STORAGE } from "../../config/constants.js";
import { env } from "../../config/env.js";
import { asUser, query, tx } from "../../core/db.js";
import { AppError, badRequest, notFound } from "../../core/errors.js";
import { acquireLock } from "../../core/redis.js";
import { payments } from "../../providers/payments/index.js";
import { storage } from "../../providers/storage/index.js";

export interface ReserveInput {
  sevaId: string;
  slotId?: string;
  muhuratId?: string;
  devoteeName: string;
  gotra?: string;
  address?: string;
  familyMemberId?: string;
}

const BOOKING_COLUMNS = `
  id, seva_id, temple_id, kind, slot_at, amount_paise, devotee_name, gotra, address,
  pandit_id, created_at, payment_status, fulfilment_status, expires_at,
  (select jsonb_build_object('verified_at', e.verified_at, 'pandit_name', e.pandit_name, 'media_url', e.proof_media_url)
     from fulfilment_events e
    where e.booking_id = bookings.id and e.verified_at is not null
    order by e.created_at desc limit 1) as proof`;

const newBookingId = () => `${BOOKING.idPrefix}${Date.now().toString(36).toUpperCase()}${randomBytes(2).toString("hex").toUpperCase()}`;

/**
 * POST /v1/bookings/reserve.
 * A Redis lock plus `SELECT ... FOR UPDATE` guarantees the last place in a
 * slot is sold once. Nothing is debited here: the booking is PENDING and its
 * slot is held until `expires_at`.
 */
export async function reserve(userId: string, input: ReserveInput) {
  const seva = (await query<{ id: string; temple_id: string; kind: string; price_paise: number }>(
    "select id, temple_id, kind, price_paise from seva_offerings where id = $1 and active", [input.sevaId])).rows[0];
  if (!seva) throw notFound("That seva");

  const isGrah = seva.kind === "grah_pravesh";
  if (isGrah && (!input.muhuratId || !input.address?.trim())) throw badRequest("A muhurat and a home address are required.");
  if (!isGrah && !input.slotId) throw badRequest("A time slot is required.");

  const lockKey = isGrah ? null : `lock:slot:${input.slotId}`;
  const release = lockKey ? await acquireLock(lockKey, BOOKING.lockTtlMs, BOOKING.lockRetries, BOOKING.lockRetryDelayMs) : null;
  if (lockKey && !release) throw new AppError(409, "SLOT_BUSY", "This time is being booked by someone else. Please try again.");

  try {
    return await tx(async (client) => {
      let slotAt: Date;
      if (isGrah) {
        const muhurat = (await client.query<{ starts_at: Date }>(
          "select starts_at from muhurats where id = $1 and starts_at > now()", [input.muhuratId])).rows[0];
        if (!muhurat) throw notFound("That muhurat");
        slotAt = muhurat.starts_at;
      } else {
        const slot = (await client.query<{ starts_at: Date; capacity: number; booked: number }>(
          "select starts_at, capacity, booked from seva_slots where id = $1 and seva_id = $2 and starts_at > now() for update",
          [input.slotId, seva.id])).rows[0];
        if (!slot) throw notFound("That time slot");
        if (slot.booked >= slot.capacity) throw new AppError(409, "SLOT_FULL", "This time is full. Nothing was debited.");
        await client.query("update seva_slots set booked = booked + 1 where id = $1", [input.slotId]);
        slotAt = slot.starts_at;
      }

      const pandit = isGrah
        ? (await client.query<{ id: string }>(
            "select pandit_id as id from pandit_temple_requests where temple_id = $1 and status = 'approved' order by decided_at, pandit_id limit 1", [seva.temple_id])).rows[0]
        : undefined;
      const id = newBookingId();
      const booking = (await client.query(
        `insert into bookings (id, user_id, seva_id, temple_id, kind, slot_id, muhurat_id, slot_at, amount_paise,
                               devotee_name, gotra, address, pandit_id, family_member_id, payment_status, expires_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'pending', now() + make_interval(mins => $15))
         returning ${BOOKING_COLUMNS}`,
        [id, userId, seva.id, seva.temple_id, seva.kind, isGrah ? null : input.slotId, isGrah ? input.muhuratId : null, slotAt,
         seva.price_paise, input.devoteeName.trim(), input.gotra?.trim() || null, isGrah ? input.address!.trim() : null,
         pandit?.id ?? null, input.familyMemberId ?? null, env.BOOKING_HOLD_MINUTES],
      )).rows[0];

      const order = await payments.createOrder({ bookingId: id, amountPaise: seva.price_paise });
      await client.query(
        `insert into payments (booking_id, provider, provider_order_id, idempotency_key, amount_paise, status)
         values ($1,$2,$3,$4,$5,'created')`,
        [id, order.provider, order.orderId, `order:${order.orderId}`, seva.price_paise],
      );
      return { booking, payment: order };
    });
  } finally {
    await release?.();
  }
}

/** Gives a held place back. Call inside the transaction that fails the booking. */
async function releaseSlot(client: pg.PoolClient, slotId: string | null) {
  if (slotId) await client.query("update seva_slots set booked = greatest(booked - 1, 0) where id = $1", [slotId]);
}

/**
 * Applies a payment result to a booking. Idempotent: applying the same paid
 * result twice changes nothing the second time. Used by the client
 * confirmation and by the gateway webhook alike.
 */
export async function settle(orderId: string, result: { status: "paid" | "failed"; paymentId: string }, ownerId?: string) {
  return tx(async (client) => {
    const row = (await client.query<{
      booking_id: string; user_id: string; payment_status: string; expires_at: Date | null; slot_id: string | null;
    }>(
      `select p.booking_id, b.user_id, b.payment_status, b.expires_at, b.slot_id
       from payments p join bookings b on b.id = p.booking_id
       where p.provider_order_id = $1 for update of b`,
      [orderId])).rows[0];
    if (!row || (ownerId && row.user_id !== ownerId)) throw notFound("That booking");

    if (row.payment_status === "pending") {
      const expired = row.expires_at !== null && row.expires_at.getTime() < Date.now();
      if (result.status === "paid" && !expired) {
        await client.query("update bookings set payment_status = 'paid', fulfilment_status = 'awaiting_trust', expires_at = null where id = $1", [row.booking_id]);
        await client.query("update payments set status = 'paid', provider_payment_id = $2, paid_at = now() where booking_id = $1", [row.booking_id, result.paymentId]);
        await client.query("insert into fulfilment_events (booking_id, status, note) values ($1, 'awaiting_trust', 'Payment received')", [row.booking_id]);
      } else if (result.status === "paid" && expired) {
        // Late debit: money arrived after the hold ended. The slot may be gone, so refund.
        await client.query("update bookings set payment_status = 'refund_pending', expires_at = null where id = $1", [row.booking_id]);
        await client.query("update payments set status = 'paid', provider_payment_id = $2, paid_at = now() where booking_id = $1", [row.booking_id, result.paymentId]);
        await releaseSlot(client, row.slot_id);
      } else {
        await client.query("update bookings set payment_status = 'failed', expires_at = null where id = $1", [row.booking_id]);
        await client.query("update payments set status = 'failed' where booking_id = $1", [row.booking_id]);
        await releaseSlot(client, row.slot_id);
      }
    }
    return (await client.query(`select ${BOOKING_COLUMNS} from bookings where id = $1`, [row.booking_id])).rows[0];
  });
}

/** POST /v1/bookings/:id/pay : the client reports payment complete; the provider confirms it. */
export async function pay(userId: string, bookingId: string, payload: unknown) {
  const order = (await query<{ provider_order_id: string }>(
    `select p.provider_order_id from payments p join bookings b on b.id = p.booking_id where b.id = $1 and b.user_id = $2`,
    [bookingId, userId])).rows[0];
  if (!order) throw notFound("That booking");
  const result = await payments.confirm({ orderId: order.provider_order_id, payload });
  return settle(order.provider_order_id, result, userId);
}

/**
 * The proof photo is private. A booking read by its devotee carries a link to
 * it that works for a short time, in place of the stored path.
 */
async function withProofLink<T extends { proof?: { media_url?: string | null } | null }>(booking: T): Promise<T> {
  const path = booking.proof?.media_url;
  if (path) booking.proof = { ...booking.proof, media_url: await storage.signedUrl(STORAGE.proofBucket, path) };
  return booking;
}

/** Bookings are read as the user, so row-level security does the filtering. */
export const listMine = async (userId: string) =>
  Promise.all((await asUser(userId, async (client) => (await client.query(`select ${BOOKING_COLUMNS} from bookings order by slot_at desc`)).rows)).map(withProofLink));

export const getMine = (userId: string, id: string) =>
  asUser(userId, async (client) => {
    const booking = (await client.query(`select ${BOOKING_COLUMNS} from bookings where id = $1`, [id])).rows[0];
    if (!booking) throw notFound("That booking");
    const events = (await client.query(
      "select status, note, verified_at, pandit_name, proof_media_url, created_at from fulfilment_events where booking_id = $1 order by created_at",
      [id])).rows;
    return { ...(await withProofLink(booking)), fulfilment_events: events.map(({ proof_media_url: _path, ...event }) => event) };
  });

/** Worker job: fail PENDING bookings whose hold has ended and give their places back. */
export async function expireHolds(): Promise<number> {
  return tx(async (client) => {
    const { rows } = await client.query<{ id: string; slot_id: string | null }>(
      `update bookings set payment_status = 'failed', expires_at = null
       where payment_status = 'pending' and expires_at < now() returning id, slot_id`);
    for (const row of rows) {
      await client.query("update payments set status = 'failed' where booking_id = $1 and status = 'created'", [row.id]);
      await releaseSlot(client, row.slot_id);
    }
    return rows.length;
  });
}
