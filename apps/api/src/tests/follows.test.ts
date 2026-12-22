import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { asUser, pool } from "../core/db.js";
import { api, cleanUp, devotee, follow, staff, TEST } from "./helpers.js";

after(cleanUp);

let trust: string;
before(async () => { trust = await staff("trust.lingaraj"); });

const darshans = async (token?: string) => (await api("GET", "/temples/lingaraj/darshans", { token })).body as { state: string; youtube_video_id: string | null; fallback_url: string | null; locked: boolean }[];
const followerCount = async () => ((await api("GET", "/temples")).body as { id: string; follower_count: number }[]).find((t) => t.id === "lingaraj")!.follower_count;

test("following and unfollowing a temple", async () => {
  const me = await devotee();
  const before = await followerCount();
  assert.deepEqual((await api("GET", "/me/follows", { token: me.token })).body, { temple_ids: [] });

  assert.deepEqual((await follow(me.token, "lingaraj")).body, { temple_ids: ["lingaraj"] });
  assert.deepEqual((await follow(me.token, "lingaraj")).body, { temple_ids: ["lingaraj"] }, "following twice changes nothing");
  assert.equal(await followerCount(), before + 1);
  await follow(me.token, "cuttack-chandi");
  assert.deepEqual((await api("GET", "/me/follows", { token: me.token })).body.temple_ids.sort(), ["cuttack-chandi", "lingaraj"]);

  assert.deepEqual((await follow(me.token, "lingaraj", false)).body, { temple_ids: ["cuttack-chandi"] });
  assert.equal(await followerCount(), before);
  assert.equal((await follow(me.token, "no-such-temple")).status, 404);
  assert.equal((await api("PUT", "/temples/lingaraj/follow")).status, 401, "following needs sign-in");
});

test("the live darshan link is sent only to followers", async () => {
  const [follower, stranger] = [await devotee(), await devotee()];
  await follow(follower.token, "lingaraj");

  const open = await darshans(follower.token);
  const live = open.find((d) => d.state === "live")!;
  assert.ok(live.youtube_video_id, "a follower gets the video");
  assert.ok(open.every((d) => d.locked === false));

  for (const token of [stranger.token, undefined]) {
    const closed = await darshans(token);
    assert.equal(closed.length, open.length, "the schedule itself is visible to all");
    assert.ok(closed.every((d) => d.locked && d.youtube_video_id === null && d.fallback_url === null), "but no video and no link");
  }

  // Unfollowing closes it again.
  await follow(follower.token, "lingaraj", false);
  assert.ok((await darshans(follower.token)).every((d) => d.locked));
});

test("a temple's pandits are listed for followers only, while everyone sees how many there are", async () => {
  const [follower, stranger] = [await devotee(), await devotee()];
  await follow(follower.token, "lingaraj");

  const listed = await api("GET", "/temples/lingaraj/pandits", { token: follower.token });
  assert.equal(listed.status, 200);
  assert.ok(listed.body.length >= 1);
  assert.equal(listed.body[0].kyc_status, "verified");

  const refused = await api("GET", "/temples/lingaraj/pandits", { token: stranger.token });
  assert.equal(refused.status, 403);
  assert.equal(refused.body.error.code, "FOLLOW_REQUIRED");
  assert.equal((await api("GET", "/temples/lingaraj/pandits")).status, 401);

  const temple = ((await api("GET", "/temples")).body as { id: string; pandit_count: number }[]).find((t) => t.id === "lingaraj")!;
  assert.equal(temple.pandit_count, listed.body.length);
});

test("the same rules hold in the database: a stranger's session sees no temple posts, darshan links or follows of others", async () => {
  const [follower, stranger] = [await devotee(), await devotee()];
  await follow(follower.token, "lingaraj");
  const post = await api("POST", "/staff/feed", { token: trust, body: { temple_id: "lingaraj", kind: "announcement", title: { en: `${TEST} gated` }, body: { en: "Text." } } });
  const count = (userId: string, sql: string, params: unknown[] = []) => asUser(userId, async (db) => (await db.query(sql, params)).rowCount);

  assert.equal(await count(follower.id, "select 1 from feed_posts where id = $1", [post.body.id]), 1);
  assert.equal(await count(stranger.id, "select 1 from feed_posts where id = $1", [post.body.id]), 0);
  assert.ok((await count(follower.id, "select 1 from darshan_schedules where temple_id = 'lingaraj'"))! > 0);
  assert.equal(await count(stranger.id, "select 1 from darshan_schedules where temple_id = 'lingaraj'"), 0);
  assert.equal(await count(stranger.id, "select 1 from temple_follows"), 0, "nobody can see who else follows a temple");
  await assert.rejects(asUser(stranger.id, (db) => db.query("select 1 from pandits")), /permission denied/);
  await assert.rejects(asUser(stranger.id, (db) => db.query("select 1 from pandit_temple_requests")), /permission denied/);
  // A devotee cannot make someone else follow a temple.
  await assert.rejects(
    asUser(stranger.id, (db) => db.query("insert into temple_follows (user_id, temple_id) values ($1, 'lingaraj')", [follower.id])),
    /row-level security/);
});

test("a trust posts a live darshan link, and its followers see it at once", async () => {
  const me = await devotee();
  await follow(me.token, "lingaraj");
  const saved = await pool.query("select * from darshan_schedules where id = 'live-lingaraj'");
  try {
    const set = await api("PUT", "/staff/temples/lingaraj/live", { token: trust, body: { title: { en: `${TEST} live aarti` }, url: "https://www.youtube.com/watch?v=M7lc1UVf-VE" } });
    assert.equal(set.status, 200);
    assert.equal(set.body.live.youtube_video_id, "M7lc1UVf-VE");
    const mine = (await darshans(me.token)).find((d) => (d as unknown as { id: string }).id === "live-lingaraj")!;
    assert.equal(mine.state, "live");
    assert.equal(mine.youtube_video_id, "M7lc1UVf-VE");

    // Other forms of a YouTube address work; a channel's live page has no video and is kept as a link.
    for (const url of ["https://youtu.be/M7lc1UVf-VE", "https://www.youtube.com/live/M7lc1UVf-VE?feature=share", "https://www.youtube.com/embed/M7lc1UVf-VE"]) {
      assert.equal((await api("PUT", "/staff/temples/lingaraj/live", { token: trust, body: { title: { en: `${TEST} live` }, url } })).body.live.youtube_video_id, "M7lc1UVf-VE", url);
    }
    const channel = await api("PUT", "/staff/temples/lingaraj/live", { token: trust, body: { title: { en: `${TEST} live` }, url: "https://www.youtube.com/@example/live" } });
    assert.equal(channel.body.live.youtube_video_id, null);
    assert.equal(channel.body.live.fallback_url, "https://www.youtube.com/@example/live");

    // Only YouTube, only https, and only the temple's own trust.
    assert.equal((await api("PUT", "/staff/temples/lingaraj/live", { token: trust, body: { title: { en: "x" }, url: "https://example.com/watch?v=M7lc1UVf-VE" } })).status, 400);
    assert.equal((await api("PUT", "/staff/temples/lingaraj/live", { token: trust, body: { title: { en: "x" }, url: "http://www.youtube.com/watch?v=M7lc1UVf-VE" } })).status, 400);
    assert.equal((await api("PUT", "/staff/temples/lingaraj/live", { token: await staff("trust.chandi"), body: { title: { en: "x" }, url: "https://youtu.be/M7lc1UVf-VE" } })).status, 403);

    // Ending a bare link removes it; ending a video leaves a replay.
    assert.equal((await api("DELETE", "/staff/temples/lingaraj/live", { token: trust })).body.live, null);
    await api("PUT", "/staff/temples/lingaraj/live", { token: trust, body: { title: { en: `${TEST} live` }, url: "https://youtu.be/M7lc1UVf-VE" } });
    assert.equal((await api("DELETE", "/staff/temples/lingaraj/live", { token: trust })).body.live.state, "replay");
  } finally {
    // Put back whatever link the temple had before the test.
    await pool.query("delete from darshan_schedules where id = 'live-lingaraj'");
    for (const row of saved.rows) {
      await pool.query(
        "insert into darshan_schedules (id, temple_id, youtube_source_id, title, state, scheduled_at, current_video_id, fallback_url) values ($1,$2,$3,$4,$5,$6,$7,$8)",
        [row.id, row.temple_id, row.youtube_source_id, JSON.stringify(row.title), row.state, row.scheduled_at, row.current_video_id, row.fallback_url]);
    }
  }
});
