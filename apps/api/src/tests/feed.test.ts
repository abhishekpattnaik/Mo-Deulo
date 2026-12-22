import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { api, cleanUp, devotee, follow, staff, TEST } from "./helpers.js";

after(cleanUp);

let trust: string, admin: string;
/** A devotee who follows Lingaraj, and one who follows nothing. */
let follower: string, stranger: string;
before(async () => {
  [trust, admin] = await Promise.all([staff("trust.lingaraj"), staff("admin")]);
  [follower, stranger] = (await Promise.all([devotee(), devotee()])).map((d) => d.token);
  await follow(follower, "lingaraj");
});

const post = (over: Record<string, unknown> = {}) => ({ kind: "announcement", title: { en: `${TEST} post` }, body: { en: "Text." }, ...over });
const inHours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
const feed = async (token?: string) => ((await api("GET", "/feed", { token })).body as { id: string; kind: string; title: { en: string } }[]);
const has = async (token: string | undefined, id: string) => (await feed(token)).some((p) => p.id === id);

test("a temple's post reaches its followers only; a platform post reaches everyone", async () => {
  const temple = await api("POST", "/staff/feed", { token: trust, body: { temple_id: "lingaraj", ...post() } });
  const platform = await api("POST", "/staff/feed", { token: admin, body: { temple_id: "platform", ...post({ title: { en: `${TEST} platform` } }) } });
  assert.equal(await has(follower, temple.body.id), true);
  assert.equal(await has(stranger, temple.body.id), false);
  assert.equal(await has(undefined, temple.body.id), false, "not shown to someone who is not signed in");
  assert.equal(await has(follower, platform.body.id), true);
  assert.equal(await has(stranger, platform.body.id), true);
  assert.equal(await has(undefined, platform.body.id), true);
});

test("a scheduled post stays hidden until its time, and an ended post disappears", async () => {
  const later = await api("POST", "/staff/feed", { token: trust, body: { temple_id: "lingaraj", ...post({ publish_at: inHours(5) }) } });
  assert.equal(await has(follower, later.body.id), false, "not shown before its time");

  await api("PUT", `/staff/feed/${later.body.id}`, { token: trust, body: post({ publish_at: inHours(-1) }) });
  assert.equal(await has(follower, later.body.id), true, "shown once its time has come");

  await api("PUT", `/staff/feed/${later.body.id}`, { token: trust, body: post({ publish_at: inHours(-2), expires_at: inHours(-1) }) });
  assert.equal(await has(follower, later.body.id), false, "gone after its end time");
  // Staff still see it in the portal.
  const mine = (await api("GET", "/staff/feed?temple_id=lingaraj", { token: trust })).body as { id: string }[];
  assert.ok(mine.some((p) => p.id === later.body.id));
});

test("only the latest shloka is in the feed", async () => {
  const shloka = (title: string, hoursAgo: number) =>
    api("POST", "/staff/feed", { token: admin, body: { temple_id: "platform", ...post({ kind: "shloka", title: { en: `${TEST} ${title}` }, verse: "v", source: "s", publish_at: inHours(-hoursAgo) }) } });
  // Published into the future of every existing shloka, so these two are the newest.
  const older = await shloka("older shloka", 0.02);
  const newer = await shloka("newer shloka", 0.01);
  const shlokas = (await feed(follower)).filter((p) => p.kind === "shloka");
  assert.equal(shlokas.length, 1);
  assert.equal(shlokas[0]!.id, newer.body.id);

  // Remove the newest and the one before it takes its place.
  await api("DELETE", `/staff/feed/${newer.body.id}`, { token: admin });
  assert.equal((await feed(follower)).filter((p) => p.kind === "shloka")[0]!.id, older.body.id);
});

test("a darshan highlight must point at a darshan of the same temple, and bad posts are refused", async () => {
  const wrong = await api("POST", "/staff/feed", { token: trust, body: { temple_id: "lingaraj", ...post({ kind: "darshan", darshan_id: "d3" }) } });
  assert.equal(wrong.status, 400);
  const right = await api("POST", "/staff/feed", { token: trust, body: { temple_id: "lingaraj", ...post({ kind: "darshan", darshan_id: "d1" }) } });
  assert.equal(right.status, 201);
  assert.ok(right.body.darshan_state, "the card carries the darshan's state");
  assert.equal((await api("POST", "/staff/feed", { token: trust, body: { temple_id: "lingaraj", ...post({ kind: "video" }) } })).status, 400);
  assert.equal((await api("POST", "/staff/feed", { token: trust, body: { temple_id: "lingaraj", ...post({ title: { en: "" } }) } })).status, 400);
});
