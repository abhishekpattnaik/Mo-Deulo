import assert from "node:assert/strict";
import { after, test } from "node:test";
import { pool } from "../core/db.js";
import { api, cleanUp, devotee, oneSeatSlot, TEST } from "./helpers.js";

const SEVA = "lingaraj-archana";
after(cleanUp);

const reserve = (token: string, slotId: string) =>
  api("POST", "/bookings/reserve", { token, body: { seva_id: SEVA, slot_id: slotId, devotee_name: `${TEST} devotee` } });

test("the last place in a slot is never sold twice", async () => {
  const slot = await oneSeatSlot(SEVA);
  const people = await Promise.all([devotee(), devotee(), devotee(), devotee()]);
  const replies = await Promise.all(people.map((p) => reserve(p.token, slot)));

  const won = replies.filter((r) => r.status === 201);
  assert.equal(won.length, 1, "exactly one of four simultaneous bookings gets the place");
  for (const r of replies.filter((r) => r.status !== 201)) {
    assert.equal(r.status, 409);
    assert.ok(["SLOT_FULL", "SLOT_BUSY"].includes(r.body.error.code), `refused with ${r.body.error.code}`);
  }
  const { rows } = await pool.query("select booked, capacity from seva_slots where id = $1", [slot]);
  assert.deepEqual(rows[0], { booked: 1, capacity: 1 });
});

test("the mock payment always succeeds and starts the ritual track", async () => {
  const me = await devotee();
  const { body } = await reserve(me.token, await oneSeatSlot(SEVA));
  assert.equal(body.booking.payment_status, "pending");
  assert.equal(body.payment.provider, "mock");

  const paid = await api("POST", `/bookings/${body.booking.id}/pay`, { token: me.token, body: {} });
  assert.equal(paid.status, 200);
  assert.equal(paid.body.payment_status, "paid");
  assert.equal(paid.body.fulfilment_status, "awaiting_trust");
});

test("paying twice changes nothing the second time", async () => {
  const me = await devotee();
  const { body } = await reserve(me.token, await oneSeatSlot(SEVA));
  const id = body.booking.id;
  const first = await api("POST", `/bookings/${id}/pay`, { token: me.token, body: {} });
  const second = await api("POST", `/bookings/${id}/pay`, { token: me.token, body: {} });
  assert.equal(second.status, 200);
  assert.equal(second.body.payment_status, "paid");
  assert.equal(second.body.fulfilment_status, first.body.fulfilment_status);

  const events = await pool.query("select count(*)::int as n from fulfilment_events where booking_id = $1", [id]);
  assert.equal(events.rows[0].n, 1, "the ritual track was started once");
  const payments = await pool.query("select count(*)::int as n from payments where booking_id = $1 and status = 'paid'", [id]);
  assert.equal(payments.rows[0].n, 1, "there is one paid payment");
});

test("a full slot refuses a later booking and debits nothing", async () => {
  const slot = await oneSeatSlot(SEVA);
  const [first, second] = [await devotee(), await devotee()];
  assert.equal((await reserve(first.token, slot)).status, 201);
  const refused = await reserve(second.token, slot);
  assert.equal(refused.status, 409);
  assert.equal(refused.body.error.code, "SLOT_FULL");
  const mine = await api("GET", "/bookings", { token: second.token });
  assert.equal(mine.body.length, 0, "the refused devotee has no booking and so no payment");
});

test("an unpaid booking that expires gives its place back", async () => {
  const slot = await oneSeatSlot(SEVA);
  const me = await devotee();
  const { body } = await reserve(me.token, slot);
  await pool.query("update bookings set expires_at = now() - interval '1 minute' where id = $1", [body.booking.id]);
  const { expireHolds } = await import("../modules/bookings/service.js");
  await expireHolds();
  const { rows } = await pool.query("select booked from seva_slots where id = $1", [slot]);
  assert.equal(rows[0].booked, 0);
  const now = await api("GET", `/bookings/${body.booking.id}`, { token: me.token });
  assert.equal(now.body.payment_status, "failed");
});
