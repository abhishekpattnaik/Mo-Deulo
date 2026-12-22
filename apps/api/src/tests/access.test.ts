import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { asUser } from "../core/db.js";
import { api, cleanUp, devotee, oneSeatSlot, staff, TEST } from "./helpers.js";

after(cleanUp);

let lingaraj: string, chandi: string, admin: string;
before(async () => { [lingaraj, chandi, admin] = await Promise.all([staff("trust.lingaraj"), staff("trust.chandi"), staff("admin")]); });

const today = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
const ritual = { ritual_type: "aarti", title: { en: `${TEST} ritual` }, starts_at: "03:17", days_of_week: [1] };
const post = { kind: "announcement", title: { en: `${TEST} post` }, body: { en: "Text." } };

test("a devotee cannot see another devotee's booking", async () => {
  const [owner, other] = [await devotee(), await devotee()];
  const { body } = await api("POST", "/bookings/reserve", {
    token: owner.token, body: { seva_id: "lingaraj-archana", slot_id: await oneSeatSlot("lingaraj-archana"), devotee_name: `${TEST} owner` },
  });
  const id = body.booking.id;
  assert.equal((await api("GET", `/bookings/${id}`, { token: owner.token })).status, 200);
  assert.equal((await api("GET", `/bookings/${id}`, { token: other.token })).status, 404);
  assert.equal((await api("GET", "/bookings", { token: other.token })).body.length, 0);
  assert.equal((await api("POST", `/bookings/${id}/pay`, { token: other.token, body: {} })).status, 404);

  // The same holds below the API: row-level security hides the row from the other devotee's database session.
  const seen = await asUser(other.id, async (db) => (await db.query("select id from bookings where id = $1", [id])).rowCount);
  assert.equal(seen, 0);
});

test("a devotee cannot write bookings or alerts directly in the database", async () => {
  const me = await devotee();
  await api("GET", "/bookings", { token: me.token }); // makes sure the devotee's row exists
  await assert.rejects(asUser(me.id, (db) => db.query("update bookings set payment_status = 'paid'")), /permission denied/);
  await assert.rejects(
    asUser(me.id, (db) => db.query("insert into notifications (user_id, ref_type, ref_id, type, scheduled_at) values ($1, 'x', 'x', 'x', now())", [me.id])),
    /permission denied/);
});

test("portal endpoints refuse a devotee and an unsigned caller", async () => {
  const me = await devotee();
  assert.equal((await api("GET", `/staff/worklist?temple_id=lingaraj&date=${today}`)).status, 401);
  assert.equal((await api("GET", `/staff/worklist?temple_id=lingaraj&date=${today}`, { token: me.token })).status, 403);
  assert.equal((await api("POST", "/staff/feed", { token: me.token, body: { temple_id: "lingaraj", ...post } })).status, 403);
});

test("a trust reaches only its own temple; the admin reaches both", async () => {
  for (const path of [`/staff/worklist?temple_id=TEMPLE&date=${today}`, "/staff/rituals?temple_id=TEMPLE", "/staff/feed?temple_id=TEMPLE"]) {
    const at = (temple: string) => path.replace("TEMPLE", temple);
    assert.equal((await api("GET", at("lingaraj"), { token: lingaraj })).status, 200, `lingaraj trust, own temple: ${path}`);
    assert.equal((await api("GET", at("cuttack-chandi"), { token: lingaraj })).status, 403, `lingaraj trust, other temple: ${path}`);
    assert.equal((await api("GET", at("cuttack-chandi"), { token: chandi })).status, 200, `chandi trust, own temple: ${path}`);
    assert.equal((await api("GET", at("lingaraj"), { token: admin })).status, 200, `admin, lingaraj: ${path}`);
    assert.equal((await api("GET", at("cuttack-chandi"), { token: admin })).status, 200, `admin, chandi: ${path}`);
  }
});

test("a trust cannot change another temple's ritual or post, nor post for the platform", async () => {
  assert.equal((await api("POST", "/staff/rituals", { token: lingaraj, body: { temple_id: "cuttack-chandi", ...ritual } })).status, 403);
  assert.equal((await api("POST", "/staff/feed", { token: lingaraj, body: { temple_id: "cuttack-chandi", ...post } })).status, 403);
  assert.equal((await api("POST", "/staff/feed", { token: lingaraj, body: { temple_id: "platform", ...post } })).status, 403);

  const theirRitual = await api("POST", "/staff/rituals", { token: chandi, body: { temple_id: "cuttack-chandi", ...ritual } });
  const theirPost = await api("POST", "/staff/feed", { token: chandi, body: { temple_id: "cuttack-chandi", ...post } });
  assert.equal(theirRitual.status, 201);
  assert.equal(theirPost.status, 201);
  assert.equal((await api("PUT", `/staff/rituals/${theirRitual.body.id}`, { token: lingaraj, body: ritual })).status, 403);
  assert.equal((await api("DELETE", `/staff/rituals/${theirRitual.body.id}`, { token: lingaraj })).status, 403);
  assert.equal((await api("PUT", `/staff/feed/${theirPost.body.id}`, { token: lingaraj, body: post })).status, 403);
  assert.equal((await api("DELETE", `/staff/feed/${theirPost.body.id}`, { token: lingaraj })).status, 403);

  // The admin may do all of it.
  assert.equal((await api("DELETE", `/staff/rituals/${theirRitual.body.id}`, { token: admin })).status, 200);
  assert.equal((await api("DELETE", `/staff/feed/${theirPost.body.id}`, { token: admin })).status, 200);
  const platform = await api("POST", "/staff/feed", { token: admin, body: { temple_id: "platform", ...post } });
  assert.equal(platform.status, 201);
});

test("a trust cannot work on another temple's booking", async () => {
  const me = await devotee();
  const { body } = await api("POST", "/bookings/reserve", {
    token: me.token, body: { seva_id: "lingaraj-archana", slot_id: await oneSeatSlot("lingaraj-archana"), devotee_name: `${TEST} devotee` },
  });
  await api("POST", `/bookings/${body.booking.id}/pay`, { token: me.token, body: {} });
  const act = (token: string) => api("POST", `/staff/bookings/${body.booking.id}/fulfilment`, { token, body: { action: "accept" } });
  assert.equal((await act(chandi)).status, 403);
  assert.equal((await act(lingaraj)).status, 200);
  assert.equal((await act(lingaraj)).status, 409, "accepting twice is refused: the ritual track only moves forward");
});
