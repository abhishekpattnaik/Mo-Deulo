/** Photos, likes, comments, saved posts and activity. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { env } from "../config/env.js";
import { pool } from "../core/db.js";
import { api, cleanUp, devotee, follow, staff, TEST } from "./helpers.js";

after(cleanUp);

let trust: string;
before(async () => { trust = await staff("trust.chandi"); });

/** A one-pixel PNG. */
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const image = { content_type: "image/png", data_base64: PIXEL };
const served = async (url: string) => (await fetch(url.replace(env.SUPABASE_STORAGE_PUBLIC_URL, env.SUPABASE_STORAGE_URL))).status;

type Person = Awaited<ReturnType<typeof devotee>>;
async function member(name: string): Promise<Person> {
  const me = await devotee();
  const made = await api("PUT", "/me/social", { token: me.token, body: { display_name: `${TEST} ${name}`, username: `t_${randomUUID().replace(/-/g, "").slice(0, 14)}` } });
  assert.equal(made.status, 200);
  return me;
}
type Post = { id: string; images: string[]; image_url: string | null; category: string | null; hashtags: string[]; temple_id: string | null; like_count: number; comment_count: number; liked: boolean; bookmarked: boolean; top_comment: { author_name: string; body: string } | null };
const write = async (who: Person, body: Record<string, unknown>) => api<Post>("POST", "/posts", { token: who.token, body: { ...body, body: `${TEST} ${body.body}` } });
type Activity = { unread: number; items: { kind: string; post_id: string | null; temple_id: string | null; unread: boolean; actor: { id: string; display_name: string } | null; temple_name: { en: string } | null }[] };
const activity = async (who: Person) => (await api<Activity>("GET", "/me/activity", { token: who.token })).body;

test("a post carries up to five photos in order, a category, a temple and its hashtags", async () => {
  const author = await member("Photographer");
  const made = await write(author, { body: "Morning at the temple #Darshan #ମନ୍ଦିର #darshan", images: [image, image, image], category: "darshan", temple_id: "lingaraj" });
  assert.equal(made.status, 201);
  assert.equal(made.body.images.length, 3);
  assert.equal(new Set(made.body.images).size, 3, "each photo is its own file");
  assert.equal(made.body.image_url, made.body.images[0], "the first photo is the cover");
  for (const url of made.body.images) assert.equal(await served(url), 200);
  assert.deepEqual([made.body.category, made.body.temple_id], ["darshan", "lingaraj"]);
  assert.deepEqual(made.body.hashtags, ["darshan", "ମନ୍ଦିର"], "hashtags are lower-cased and listed once, in any script");

  assert.equal((await write(author, { body: "six", images: Array(6).fill(image) })).status, 400, "at most five photos");
  assert.equal((await write(author, { body: "bad", images: [image, { content_type: "image/gif", data_base64: PIXEL }] })).status, 400, "one bad photo refuses the whole post");
  assert.equal((await write(author, { body: "bad", category: "politics" })).status, 400);
  assert.equal((await write(author, { body: "bad", temple_id: "nowhere" })).status, 400);
  const mine = (await api("GET", `/people/${author.id}`, { token: author.token })).body.posts as Post[];
  assert.equal(mine.length, 1, "a refused post leaves nothing behind");

  // Deleting the post removes every photo.
  await api("DELETE", `/posts/${made.body.id}`, { token: author.token });
  for (const url of made.body.images) assert.notEqual(await served(url), 200);
  assert.equal((await pool.query("select 1 from post_images where post_id = $1", [made.body.id])).rowCount, 0);
});

test("likes and saves are switches: on twice is on once, off twice is off, and each devotee has their own", async () => {
  const [author, a, b] = [await member("Liked"), await member("One"), await member("Two")];
  const { body: p } = await write(author, { body: "a post to like" });
  const set = async (who: Person, method: "PUT" | "DELETE", what: "like" | "bookmark") => (await api<Post>(method, `/posts/${p.id}/${what}`, { token: who.token })).body;

  // The same request sent again (a retry, or two taps) gives the same answer.
  for (let i = 0; i < 3; i++) assert.deepEqual(await set(a, "PUT", "like").then((r) => [r.like_count, r.liked]), [1, true]);
  assert.deepEqual(await set(b, "PUT", "like").then((r) => [r.like_count, r.liked]), [2, true]);
  for (let i = 0; i < 2; i++) assert.deepEqual(await set(a, "DELETE", "like").then((r) => [r.like_count, r.liked]), [1, false]);
  // Many at once still count once.
  await Promise.all(Array.from({ length: 6 }, () => set(a, "PUT", "like")));
  assert.equal((await api<Post>("GET", `/posts/${p.id}`, { token: a.token })).body.like_count, 2);

  // Who liked it, newest first, with whether the viewer follows them.
  await api("PUT", `/people/${b.id}/follow`, { token: a.token });
  const likers = (await api("GET", `/posts/${p.id}/likes`, { token: a.token })).body as { id: string; is_following: boolean; is_me: boolean }[];
  assert.deepEqual(likers.map((l) => l.id).sort(), [a.id, b.id].sort());
  assert.equal(likers.find((l) => l.id === b.id)!.is_following, true);
  assert.equal(likers.find((l) => l.id === a.id)!.is_me, true);

  // Saving is the same kind of switch, and private to each devotee.
  for (let i = 0; i < 2; i++) assert.equal((await set(a, "PUT", "bookmark")).bookmarked, true);
  assert.deepEqual(((await api("GET", "/me/saved", { token: a.token })).body as Post[]).map((s) => s.id), [p.id]);
  assert.deepEqual((await api("GET", "/me/saved", { token: b.token })).body, []);
  assert.equal((await api<Post>("GET", `/posts/${p.id}`, { token: b.token })).body.bookmarked, false);
  for (let i = 0; i < 2; i++) assert.equal((await set(a, "DELETE", "bookmark")).bookmarked, false);
  assert.deepEqual((await api("GET", "/me/saved", { token: a.token })).body, []);

  assert.equal((await api("PUT", `/posts/${randomUUID()}/like`, { token: a.token })).status, 404);
  assert.equal((await api("PUT", `/posts/${p.id}/bookmark`)).status, 401);
  // When the post goes, its likes and saves go with it.
  await set(a, "PUT", "bookmark");
  await api("DELETE", `/posts/${p.id}`, { token: author.token });
  assert.deepEqual((await api("GET", "/me/saved", { token: a.token })).body, []);
  assert.equal((await pool.query("select 1 from post_likes where post_id = $1", [p.id])).rowCount, 0);
});

test("comments: written under a public name, counted, previewed, and deleted by their writer only", async () => {
  const [author, reader] = [await member("Host"), await member("Guest")];
  const { body: p } = await write(author, { body: "a post to talk about" });
  const say = (who: Person, body: string) => api("POST", `/posts/${p.id}/comments`, { token: who.token, body: { body } });

  assert.equal((await say(await devotee(), "hello")).status, 409, "commenting needs a public profile");
  assert.equal((await say(reader, "   ")).status, 400);
  assert.equal((await say(reader, "x".repeat(501))).status, 400);
  const first = await say(reader, "Jai Jagannath");
  assert.equal(first.status, 201);
  assert.deepEqual([first.body.body, first.body.mine, first.body.author.display_name], ["Jai Jagannath", true, `${TEST} Guest`]);
  const second = await say(author, "Thank you");

  const list = (await api("GET", `/posts/${p.id}/comments`, { token: author.token })).body as { id: string; body: string; mine: boolean }[];
  assert.deepEqual(list.map((c) => [c.body, c.mine]), [["Jai Jagannath", false], ["Thank you", true]], "oldest first, as a conversation reads");
  const seen = (await api<Post>("GET", `/posts/${p.id}`, { token: reader.token })).body;
  assert.equal(seen.comment_count, 2);
  assert.deepEqual(seen.top_comment, { author_name: `${TEST} Host`, body: "Thank you" });

  // Not even the post's author deletes someone else's comment.
  assert.equal((await api("DELETE", `/comments/${first.body.id}`, { token: author.token })).status, 404);
  assert.equal((await api("DELETE", `/comments/${first.body.id}`, { token: reader.token })).status, 200);
  assert.equal((await api("DELETE", `/comments/${first.body.id}`, { token: reader.token })).status, 404, "already gone");
  assert.equal((await api<Post>("GET", `/posts/${p.id}`, { token: reader.token })).body.comment_count, 1);
  assert.equal((await api("GET", `/posts/${p.id}/comments`)).status, 401);
  void second;
});

test("a temple's post carries photos and is liked, saved and discussed by its followers only", async () => {
  const [follower, stranger] = [await member("Follower"), await member("Stranger")];
  await follow(follower.token, "cuttack-chandi");
  const made = await api("POST", "/staff/feed", { token: trust, body: {
    temple_id: "cuttack-chandi", kind: "festival", title: { en: `${TEST} Durga Puja` }, body: { en: "Join us. #DurgaPuja" }, event_date: "2027-10-08", images: [image, image],
  } });
  assert.equal(made.status, 201);
  assert.equal(made.body.images.length, 2);
  const id = made.body.id as string;

  const seen = ((await api("GET", "/feed", { token: follower.token })).body as (Post & { type: string; author: { kind: string; verified: boolean } })[]).find((p) => p.id === id)!;
  assert.deepEqual([seen.type, seen.author.kind, seen.author.verified, seen.category], ["temple", "temple", true, "festivals"]);
  assert.equal(seen.images.length, 2);
  assert.deepEqual(seen.hashtags, ["durgapuja"]);
  assert.ok(((await api("GET", "/temples/cuttack-chandi/posts", { token: follower.token })).body as Post[]).some((p) => p.id === id));
  assert.equal(((await api("GET", "/temples/cuttack-chandi/posts", { token: stranger.token })).body as Post[]).length, 0, "a temple's posts are for its followers");

  assert.equal((await api<Post>("PUT", `/posts/${id}/like`, { token: follower.token })).body.like_count, 1);
  assert.equal((await api<Post>("PUT", `/posts/${id}/bookmark`, { token: follower.token })).body.bookmarked, true);
  assert.equal((await api("POST", `/posts/${id}/comments`, { token: follower.token, body: { body: "We will come" } })).status, 201);
  // Someone who does not follow the temple cannot reach the post at all.
  for (const [method, path] of [["PUT", "like"], ["PUT", "bookmark"], ["GET", "comments"], ["GET", "likes"]] as const) {
    assert.equal((await api(method, `/posts/${id}/${path}`, { token: stranger.token })).status, 404, path);
  }
  assert.equal((await api("POST", `/posts/${id}/comments`, { token: stranger.token, body: { body: "hi" } })).status, 404);

  // Editing without photos keeps them; sending photos replaces them; deleting removes them.
  const body = { kind: "festival", title: { en: `${TEST} Durga Puja` }, body: { en: "Join us." }, event_date: "2027-10-08" };
  assert.equal((await api("PUT", `/staff/feed/${id}`, { token: trust, body })).body.images.length, 2);
  const replaced = await api("PUT", `/staff/feed/${id}`, { token: trust, body: { ...body, images: [image] } });
  assert.equal(replaced.body.images.length, 1);
  for (const url of made.body.images) assert.notEqual(await served(url), 200);
  assert.equal((await api("POST", "/staff/feed", { token: trust, body: { ...body, temple_id: "cuttack-chandi", images: Array(6).fill(image) } })).status, 400);
  await api("DELETE", `/staff/feed/${id}`, { token: trust });
  assert.notEqual(await served(replaced.body.images[0]), 200);
  assert.deepEqual((await api("GET", "/me/saved", { token: follower.token })).body, []);
});

test("activity: a like, a comment and a follow reach the devotee they concern, once, and are read", async () => {
  const [author, fan] = [await member("Noticed"), await member("Fan")];
  const { body: p } = await write(author, { body: "a post that gets noticed" });
  assert.deepEqual(await activity(author), { unread: 0, items: [] });

  // A like is announced once however often it is undone and redone; one's own like is not announced.
  await api("PUT", `/posts/${p.id}/like`, { token: fan.token });
  await api("DELETE", `/posts/${p.id}/like`, { token: fan.token });
  await api("PUT", `/posts/${p.id}/like`, { token: fan.token });
  await api("PUT", `/posts/${p.id}/like`, { token: author.token });
  await api("PUT", `/posts/${p.id}/bookmark`, { token: fan.token });
  let mine = await activity(author);
  assert.deepEqual(mine.items.map((i) => [i.kind, i.actor?.id, i.post_id, i.unread]), [["like", fan.id, p.id, true]]);

  await api("POST", `/posts/${p.id}/comments`, { token: fan.token, body: { body: "Beautiful" } });
  await api("POST", `/posts/${p.id}/comments`, { token: author.token, body: { body: "Thank you" } });
  await api("PUT", `/people/${author.id}/follow`, { token: fan.token });
  await api("DELETE", `/people/${author.id}/follow`, { token: fan.token });
  await api("PUT", `/people/${author.id}/follow`, { token: fan.token });
  mine = await activity(author);
  assert.deepEqual(mine.items.map((i) => i.kind), ["follow", "comment", "like"], "newest first");
  assert.equal(mine.unread, 3);
  assert.equal(mine.items[0]!.actor!.display_name, `${TEST} Fan`);
  assert.deepEqual(await activity(fan), { unread: 0, items: [] }, "nothing of this concerns the fan");

  assert.deepEqual((await api("POST", "/me/activity/read", { token: author.token })).body, { unread: 0 });
  mine = await activity(author);
  assert.deepEqual([mine.unread, mine.items.every((i) => !i.unread), mine.items.length], [0, true, 3]);
  assert.equal((await api("GET", "/me/activity")).status, 401);

  // Activity about a post goes when the post goes.
  await api("DELETE", `/posts/${p.id}`, { token: author.token });
  assert.deepEqual((await activity(author)).items.map((i) => i.kind), ["follow"]);
});

test("activity: followers hear when their temple goes live, and a pandit hears the trust's decision", async () => {
  const [follower, stranger, pandit] = [await member("Watcher"), await member("Elsewhere"), await member("Pandit")];
  await follow(follower.token, "cuttack-chandi");
  const saved = await pool.query("select * from darshan_schedules where id = 'live-cuttack-chandi'");
  try {
    await api("DELETE", "/staff/temples/cuttack-chandi/live", { token: trust });
    const live = { title: { en: `${TEST} live aarti` }, url: "https://youtu.be/M7lc1UVf-VE" };
    assert.equal((await api("PUT", "/staff/temples/cuttack-chandi/live", { token: trust, body: live })).status, 200);
    assert.equal((await api("PUT", "/staff/temples/cuttack-chandi/live", { token: trust, body: live })).status, 200);
    const heard = await activity(follower);
    assert.deepEqual(heard.items.map((i) => [i.kind, i.temple_id, i.actor]), [["temple_live", "cuttack-chandi", null]], "announced once while it stays live");
    assert.equal(typeof heard.items[0]!.temple_name!.en, "string");
    assert.deepEqual((await activity(stranger)).items, []);
    // The feed bar puts the live temple first for its follower.
    const bar = (await api("GET", "/feed/bar", { token: follower.token })).body as { temples: { id: string; live: boolean }[]; people: unknown[] };
    assert.deepEqual(bar.temples.map((t) => [t.id, t.live]), [["cuttack-chandi", true]]);
  } finally {
    await pool.query("delete from darshan_schedules where id = 'live-cuttack-chandi'");
    for (const row of saved.rows) {
      const columns = Object.keys(row);
      await pool.query(`insert into darshan_schedules (${columns.join(", ")}) values (${columns.map((_, i) => `$${i + 1}`).join(", ")})`,
        columns.map((c) => (row[c] !== null && typeof row[c] === "object" && !(row[c] instanceof Date) ? JSON.stringify(row[c]) : row[c])));
    }
  }

  await api("PUT", "/me/pandit", { token: pandit.token, body: { name: { en: `${TEST} Pandit` }, speciality: { en: "Chandi Path" }, years_experience: 5, languages: ["or"], bio: { en: "Serving." } } });
  await api("POST", "/me/pandit/requests", { token: pandit.token, body: { temple_id: "cuttack-chandi" } });
  const requests = (await api("GET", "/staff/pandit-requests?temple_id=cuttack-chandi", { token: trust })).body as { id: string; pandit: { name: { en: string } } }[];
  const mine = requests.find((r) => r.pandit.name.en === `${TEST} Pandit`)!;
  await api("POST", `/staff/pandit-requests/${mine.id}/decision`, { token: trust, body: { status: "approved" } });
  assert.deepEqual((await activity(pandit)).items.map((i) => [i.kind, i.temple_id]), [["pandit_approved", "cuttack-chandi"]]);
  // A verified pandit's posts carry the badge.
  const { body: p } = await write(pandit, { body: "from a pandit" });
  assert.equal(((await api("GET", `/posts/${p.id}`, { token: follower.token })).body as { author: { verified: boolean } }).author.verified, true);
});
