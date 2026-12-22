import assert from "node:assert/strict";
import { after, test } from "node:test";
import { asUser } from "../core/db.js";
import { api, cleanUp, devotee } from "./helpers.js";

after(cleanUp);

const profile = {
  consent: true, dob: "1990-08-15", birth_time: "10:30", birth_place: "bhubaneswar",
  family: [{ id: "m-1", name: "Mother", gotra: "Kashyapa", rashi: "karka", birthday: "1962-03-04" }, { id: "m-2", name: "Father" }],
};

test("a profile is stored only with consent, and the consent is recorded", async () => {
  const me = await devotee();
  assert.deepEqual((await api("GET", "/me/profile", { token: me.token })).body, { profile: null });

  const refused = await api("PUT", "/me/profile", { token: me.token, body: { ...profile, consent: false } });
  assert.equal(refused.status, 403);
  assert.equal(refused.body.error.code, "CONSENT_REQUIRED");
  assert.equal((await api("PUT", "/me/profile", { token: me.token, body: { dob: "1990-08-15", family: [] } })).status, 403);
  assert.deepEqual((await api("GET", "/me/profile", { token: me.token })).body, { profile: null }, "nothing was stored");

  const saved = await api("PUT", "/me/profile", { token: me.token, body: profile });
  assert.equal(saved.status, 200);
  assert.ok(saved.body.profile.consent_at, "the moment of consent is recorded");
  assert.equal(saved.body.profile.dob, "1990-08-15");
  assert.equal(saved.body.profile.birth_time, "10:30");
  assert.deepEqual(saved.body.profile.family.map((m: { id: string; name: string }) => [m.id, m.name]), [["m-1", "Mother"], ["m-2", "Father"]]);
});

test("the family vault follows the phone, and withdrawing consent erases everything", async () => {
  const me = await devotee();
  const first = await api("PUT", "/me/profile", { token: me.token, body: profile });
  // One member renamed, one removed, one added.
  const next = { ...profile, family: [{ id: "m-1", name: "Maa" }, { id: "m-3", name: "Sister" }] };
  const second = await api("PUT", "/me/profile", { token: me.token, body: next });
  assert.deepEqual(second.body.profile.family.map((m: { id: string; name: string }) => [m.id, m.name]), [["m-1", "Maa"], ["m-3", "Sister"]]);
  assert.equal(second.body.profile.consent_at, first.body.profile.consent_at, "the original consent time is kept");

  assert.equal((await api("DELETE", "/me/profile", { token: me.token })).status, 200);
  assert.deepEqual((await api("GET", "/me/profile", { token: me.token })).body, { profile: null });
});

test("one devotee's profile, family, routine and bookmarks are invisible to another", async () => {
  const [a, b] = [await devotee(), await devotee()];
  await api("PUT", "/me/profile", { token: a.token, body: profile });
  await api("PUT", "/me/routine", { token: a.token, body: { days: ["2026-12-20"] } });
  await api("PUT", "/me/bookmarks", { token: a.token, body: { bookmarks: ["gita:2.47"] } });

  assert.deepEqual((await api("GET", "/me/profile", { token: b.token })).body, { profile: null });
  assert.deepEqual((await api("GET", "/me/routine", { token: b.token })).body, { days: [] });
  assert.deepEqual((await api("GET", "/me/bookmarks", { token: b.token })).body, { bookmarks: [] });
  assert.equal((await api("GET", "/me/profile")).status, 401);

  // Below the API too: the other devotee's database session sees none of these rows.
  for (const table of ["user_profiles", "family_members", "routine_log", "user_library_bookmarks"]) {
    assert.equal(await asUser(b.id, async (db) => (await db.query(`select 1 from ${table}`)).rowCount), 0, table);
  }
});

test("routine days only ever accumulate, so a phone and the server merge without losing a streak", async () => {
  const me = await devotee();
  assert.deepEqual((await api("PUT", "/me/routine", { token: me.token, body: { days: ["2026-12-20", "2026-12-21"] } })).body.days, ["2026-12-20", "2026-12-21"]);
  // A second phone that only knows about a later day sends just that; the earlier days are kept.
  assert.deepEqual((await api("PUT", "/me/routine", { token: me.token, body: { days: ["2026-12-22", "2026-12-21"] } })).body.days, ["2026-12-20", "2026-12-21", "2026-12-22"]);
  assert.equal((await api("PUT", "/me/routine", { token: me.token, body: { days: ["yesterday"] } })).status, 400);
});

test("bookmarks are replaced by the phone's list", async () => {
  const me = await devotee();
  await api("PUT", "/me/bookmarks", { token: me.token, body: { bookmarks: ["gita:2.47", "chalisa:1"] } });
  const next = await api("PUT", "/me/bookmarks", { token: me.token, body: { bookmarks: ["chalisa:1", "aarti:1", "aarti:1"] } });
  assert.deepEqual([...next.body.bookmarks].sort(), ["aarti:1", "chalisa:1"]);
  assert.deepEqual((await api("GET", "/me/bookmarks", { token: me.token })).body.bookmarks.sort(), ["aarti:1", "chalisa:1"]);
});
