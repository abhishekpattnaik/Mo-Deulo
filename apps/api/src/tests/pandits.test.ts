import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { api, cleanUp, devotee, follow, oneSeatSlot, staff, TEST } from "./helpers.js";

after(cleanUp);

let lingaraj: string, chandi: string;
before(async () => { [lingaraj, chandi] = await Promise.all([staff("trust.lingaraj"), staff("trust.chandi")]); });

const profile = (name = "Pandit") => ({ name: { en: `${TEST} ${name}` }, speciality: { en: "Rudrabhishek" }, years_experience: 9, languages: ["or", "hi"], bio: { en: "Serving for nine years." } });
type Request = { id: string; temple_id: string; status: string; pandit: { id: string; name: { en: string }; kyc_status: string } };
const requests = async (token: string, temple: string) => (await api("GET", `/staff/pandit-requests?temple_id=${temple}`, { token })).body as Request[];

test("a pandit makes a profile, marked verified for now, and nobody else's profile is touched", async () => {
  const me = await devotee();
  assert.deepEqual((await api("GET", "/me/pandit", { token: me.token })).body, { profile: null, requests: [] });
  // No profile yet: a request is refused.
  assert.equal((await api("POST", "/me/pandit/requests", { token: me.token, body: { temple_id: "lingaraj" } })).status, 409);

  const saved = await api("PUT", "/me/pandit", { token: me.token, body: profile() });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.profile.kyc_status, "verified");
  const again = await api("PUT", "/me/pandit", { token: me.token, body: { ...profile(), years_experience: 10 } });
  assert.equal(again.body.profile.id, saved.body.profile.id, "saving again updates the same profile");
  assert.equal(again.body.profile.years_experience, 10);

  assert.equal((await api("PUT", "/me/pandit", { token: me.token, body: { ...profile(), languages: [] } })).status, 400);
  assert.equal((await api("GET", "/me/pandit")).status, 401);
  assert.deepEqual((await api("GET", "/me/pandit", { token: (await devotee()).token })).body, { profile: null, requests: [] });
});

test("a pandit asks to join a temple; its trust approves, and the pandit becomes available there", async () => {
  const [pandit, follower] = [await devotee(), await devotee()];
  await follow(follower.token, "lingaraj");
  const { body: mine } = await api("PUT", "/me/pandit", { token: pandit.token, body: profile("Joiner") });
  const available = async () => ((await api("GET", "/temples/lingaraj/pandits", { token: follower.token })).body as { id: string }[]).some((p) => p.id === mine.profile.id);
  const count = async () => ((await api("GET", "/temples")).body as { id: string; pandit_count: number }[]).find((t) => t.id === "lingaraj")!.pandit_count;
  const before = await count();

  const asked = await api("POST", "/me/pandit/requests", { token: pandit.token, body: { temple_id: "lingaraj", message: "I would like to serve." } });
  assert.equal(asked.status, 201);
  assert.equal(asked.body.requests[0].status, "pending");
  assert.equal((await api("POST", "/me/pandit/requests", { token: pandit.token, body: { temple_id: "lingaraj" } })).status, 409, "asking twice is refused");
  assert.equal(await available(), false, "a pending pandit is not listed");

  // The trust sees the request; another temple's trust and a devotee do not.
  const pending = (await requests(lingaraj, "lingaraj")).find((r) => r.pandit.id === mine.profile.id)!;
  assert.equal(pending.status, "pending");
  assert.equal(pending.pandit.kyc_status, "verified");
  assert.equal((await api("GET", "/staff/pandit-requests?temple_id=lingaraj", { token: chandi })).status, 403);
  assert.equal((await api("GET", "/staff/pandit-requests?temple_id=lingaraj", { token: follower.token })).status, 403);
  assert.equal((await api("POST", `/staff/pandit-requests/${pending.id}/decision`, { token: chandi, body: { status: "approved" } })).status, 403);

  const approved = await api("POST", `/staff/pandit-requests/${pending.id}/decision`, { token: lingaraj, body: { status: "approved" } });
  assert.equal(approved.status, 200);
  assert.equal(await available(), true);
  assert.equal(await count(), before + 1);
  assert.equal((await api("GET", "/me/pandit", { token: pandit.token })).body.requests[0].status, "approved");
  assert.ok(((await api("GET", "/staff/pandits?temple_id=lingaraj", { token: lingaraj })).body as { id: string }[]).some((p) => p.id === mine.profile.id));

  // The pandit can now be given a booking at this temple, but not at one that has not approved them.
  const booker = await devotee();
  const book = async (seva: string) => {
    const { body } = await api("POST", "/bookings/reserve", { token: booker.token, body: { seva_id: seva, slot_id: await oneSeatSlot(seva), devotee_name: `${TEST} devotee` } });
    await api("POST", `/bookings/${body.booking.id}/pay`, { token: booker.token, body: {} });
    return body.booking.id as string;
  };
  const here = await book("lingaraj-archana");
  await api("POST", `/staff/bookings/${here}/fulfilment`, { token: lingaraj, body: { action: "accept" } });
  assert.equal((await api("POST", `/staff/bookings/${here}/fulfilment`, { token: lingaraj, body: { action: "assign", pandit_id: mine.profile.id } })).status, 200);
  const there = await book("chandi-archana");
  await api("POST", `/staff/bookings/${there}/fulfilment`, { token: chandi, body: { action: "accept" } });
  assert.equal((await api("POST", `/staff/bookings/${there}/fulfilment`, { token: chandi, body: { action: "assign", pandit_id: mine.profile.id } })).status, 400);

  // Removing the pandit later takes them off the list.
  await api("POST", `/staff/pandit-requests/${pending.id}/decision`, { token: lingaraj, body: { status: "rejected" } });
  assert.equal(await available(), false);
  assert.equal(await count(), before);
});

test("a rejected pandit is not listed, may ask again, and may withdraw", async () => {
  const [pandit, follower] = [await devotee(), await devotee()];
  await follow(follower.token, "cuttack-chandi");
  const { body: mine } = await api("PUT", "/me/pandit", { token: pandit.token, body: profile("Rejected") });
  await api("POST", "/me/pandit/requests", { token: pandit.token, body: { temple_id: "cuttack-chandi" } });
  const request = (await requests(chandi, "cuttack-chandi")).find((r) => r.pandit.id === mine.profile.id)!;

  await api("POST", `/staff/pandit-requests/${request.id}/decision`, { token: chandi, body: { status: "rejected" } });
  assert.equal((await api("GET", "/me/pandit", { token: pandit.token })).body.requests[0].status, "rejected");
  assert.equal(((await api("GET", "/temples/cuttack-chandi/pandits", { token: follower.token })).body as { id: string }[]).some((p) => p.id === mine.profile.id), false);

  const again = await api("POST", "/me/pandit/requests", { token: pandit.token, body: { temple_id: "cuttack-chandi" } });
  assert.equal(again.status, 201, "a rejected request may be sent again");
  assert.equal(again.body.requests[0].status, "pending");

  // Only the pandit who made a request can withdraw it.
  const other = await devotee();
  await api("PUT", "/me/pandit", { token: other.token, body: profile("Other") });
  assert.equal((await api("DELETE", `/me/pandit/requests/${again.body.requests[0].id}`, { token: other.token })).status, 404);
  assert.deepEqual((await api("DELETE", `/me/pandit/requests/${again.body.requests[0].id}`, { token: pandit.token })).body.requests, []);
  assert.equal((await api("POST", "/me/pandit/requests", { token: pandit.token, body: { temple_id: "nowhere" } })).status, 404);
  assert.equal((await api("POST", `/staff/pandit-requests/${request.id}/decision`, { token: chandi, body: { status: "maybe" } })).status, 400);
});
