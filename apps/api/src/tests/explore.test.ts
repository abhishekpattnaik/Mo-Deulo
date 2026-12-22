/** Search and Explore: what is found, and the order it comes in. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { EXPLORE } from "../config/constants.js";
import { rank, score, type Taste } from "../modules/social/explore.js";
import type { Post } from "../modules/social/posts.js";
import { api, cleanUp, devotee, follow, TEST } from "./helpers.js";

after(cleanUp);

type Person = Awaited<ReturnType<typeof devotee>> & { username: string };
async function member(name: string, cityId?: string): Promise<Person> {
  const me = await devotee();
  const username = `t_${randomUUID().replace(/-/g, "").slice(0, 14)}`;
  const made = await api("PUT", "/me/social", { token: me.token, body: { display_name: `${TEST} ${name}`, username, ...(cityId ? { city_id: cityId } : {}) } });
  assert.equal(made.status, 200);
  return { ...me, username };
}
const write = async (who: Person, body: string, more: Record<string, unknown> = {}) =>
  (await api("POST", "/posts", { token: who.token, body: { body: `${TEST} ${body}`, ...more } })).body as { id: string };
const explore = async (who: Person, query = "") => ((await api("GET", `/explore${query}`, { token: who.token })).body as { id: string; category: string | null }[]);
/** The order in which the given posts come in a list that holds other posts too. */
const order = (list: { id: string }[], ids: string[]) => list.filter((p) => ids.includes(p.id)).map((p) => p.id);
const TAG = TEST.toLowerCase().replace(/-/g, "_");

// ---- The score itself ----

const NOW = Date.parse("2026-12-01T12:00:00Z");
const hoursAgo = (h: number) => new Date(NOW - h * 3_600_000);
const sample = (over: Record<string, unknown> = {}) => ({
  temple_id: null, author: { kind: "devotee", id: "author" }, author_city: null, category: null, hashtags: [], like_count: 0, comment_count: 0, at: hoursAgo(1), ...over,
}) as unknown as Post;
const taste = (over: Partial<Taste> = {}): Taste => ({ temples: new Set(), authors: new Set(), categories: new Set(), hashtags: new Set(), ...over });
const value = (post: Post, t: Taste = taste()) => score(post, t, NOW);

test("the score: each reason a post suits a devotee adds its weight", () => {
  const base = value(sample());
  const w = EXPLORE.weights;
  const near = (got: number, expected: number, what: string) => assert.ok(Math.abs(got - expected) < 1e-9, `${what}: ${got} vs ${expected}`);
  near(value(sample({ temple_id: "lingaraj" }), taste({ temples: new Set(["lingaraj"]) })) - base, w.followedTemple, "a temple they follow");
  near(value(sample({ author_city: "puri" }), taste({ cityId: "puri" })) - base, w.sameCity, "their city");
  near(value(sample({ category: "prasad" }), taste({ categories: new Set(["prasad"]) })) - base, w.likedCategory, "a category they liked");
  near(value(sample({ hashtags: ["a", "b"] }), taste({ hashtags: new Set(["a", "b", "c"]) })) - base, 2 * w.sharedHashtag, "hashtags they liked");
  near(value(sample({ hashtags: ["a", "b", "c", "d", "e"] }), taste({ hashtags: new Set(["a", "b", "c", "d", "e"]) })) - base, 3 * w.sharedHashtag, "hashtags count up to three");
  near(value(sample(), taste({ authors: new Set(["author"]) })) - base, w.followedAuthor, "someone they follow");
  // Nothing matches by accident: other temples, cities and categories add nothing.
  near(value(sample({ temple_id: "chandi", author_city: "cuttack", category: "devotion", hashtags: ["x"] }),
    taste({ temples: new Set(["lingaraj"]), cityId: "puri", categories: new Set(["prasad"]), hashtags: new Set(["y"]) })), base, "no match");
});

test("the score: engagement counts a comment as two likes and grows slowly; freshness halves every half-life", () => {
  assert.equal(value(sample({ like_count: 4 })), value(sample({ comment_count: 2 })), "likes + comments x 2");
  assert.ok(value(sample({ like_count: 10 })) > value(sample({ like_count: 2 })));
  const gain = (from: number, to: number) => value(sample({ like_count: to })) - value(sample({ like_count: from }));
  assert.ok(gain(0, 10) > gain(1000, 1010), "ten more likes matter less to a post that has a thousand");

  const fresh = (hours: number) => value(sample({ at: hoursAgo(hours) }));
  assert.ok(Math.abs(fresh(0) - EXPLORE.recencyWeight) < 1e-9, "a new post with no engagement scores the recency weight");
  assert.ok(Math.abs(fresh(EXPLORE.halfLifeHours) - EXPLORE.recencyWeight / 2) < 1e-9);
  assert.ok(Math.abs(fresh(2 * EXPLORE.halfLifeHours) - EXPLORE.recencyWeight / 4) < 1e-9);
  assert.ok(value(sample({ at: new Date(NOW + 60_000) })) <= EXPLORE.recencyWeight, "a clock a little ahead gains nothing");
});

test("ranking: relevance first, then engagement and freshness, the same every time", () => {
  const mine = taste({ temples: new Set(["lingaraj"]), cityId: "bhubaneswar", categories: new Set(["prasad"]) });
  const posts = [
    sample({ id: "old-popular", at: hoursAgo(24 * 30), like_count: 40 }),
    sample({ id: "new-plain", at: hoursAgo(2) }),
    sample({ id: "my-temple", at: hoursAgo(20), temple_id: "lingaraj", author_city: "bhubaneswar" }),
    sample({ id: "my-taste", at: hoursAgo(20), category: "prasad" }),
    sample({ id: "new-popular", at: hoursAgo(2), like_count: 12, comment_count: 4 }),
  ];
  const ids = (list: Post[]) => list.map((p) => p.id);
  assert.deepEqual(ids(rank(posts, mine, NOW)), ["my-temple", "new-popular", "my-taste", "old-popular", "new-plain"]);
  assert.deepEqual(ids(rank([...posts].reverse(), mine, NOW)).sort(), ids(posts).sort(), "nothing is dropped or repeated");
  // With no taste known, it is engagement and freshness alone.
  assert.deepEqual(ids(rank(posts, taste(), NOW)).slice(0, 2), ["new-popular", "old-popular"]);
});

// ---- Explore, over the API ----

test("Explore puts a followed temple and the devotee's city ahead of posts that have neither", async () => {
  const [local, far, viewer] = [await member("Local", "bhubaneswar"), await member("Far", "cuttack"), await member("Viewer")];
  await follow(viewer.token, "lingaraj");
  // Written worst-first, so being newer never explains the order.
  const plain = await write(far, "no tie to the viewer");
  const sameCity = await write(local, "from the viewer's city");
  const myTemple = await write(far, "at a temple the viewer follows", { temple_id: "lingaraj" });
  const both = await write(local, "their city and their temple", { temple_id: "lingaraj" });
  const ids = [plain.id, sameCity.id, myTemple.id, both.id];

  assert.deepEqual(order(await explore(viewer, "?city_id=bhubaneswar"), ids), [both.id, myTemple.id, sameCity.id, plain.id]);
  // Someone with no ties sees them newest first: all that differs is age.
  const nobody = await member("Nobody");
  assert.deepEqual(order(await explore(nobody), ids), [both.id, myTemple.id, sameCity.id, plain.id].sort((a, b) => ids.indexOf(b) - ids.indexOf(a)));
  assert.equal((await api("GET", "/explore")).status, 401);
});

test("Explore learns from what the devotee liked and saved: the category and the hashtags", async () => {
  const [author, viewer] = [await member("Cook"), await member("Taster")];
  const likedOne = await write(author, `prasad the viewer liked #${TAG}_bhog`, { category: "prasad" });
  const savedOne = await write(author, `a verse the viewer saved #${TAG}_gita`, { category: "shlokas" });
  const samePrasad = await write(author, "another prasad post", { category: "prasad" });
  const sameTag = await write(author, `shares a hashtag #${TAG}_gita`, { category: "devotion" });
  const unrelated = await write(author, "a festival post", { category: "festivals" });
  const ids = [samePrasad.id, sameTag.id, unrelated.id];

  const before = order(await explore(viewer), ids);
  assert.deepEqual(before, [unrelated.id, sameTag.id, samePrasad.id], "before any like: newest first");
  await api("PUT", `/posts/${likedOne.id}/like`, { token: viewer.token });
  await api("PUT", `/posts/${savedOne.id}/bookmark`, { token: viewer.token });
  assert.deepEqual(order(await explore(viewer), ids), [samePrasad.id, sameTag.id, unrelated.id], "after: the liked category, then the saved post's hashtag");
  // Taking the like back takes the preference back.
  await api("DELETE", `/posts/${likedOne.id}/like`, { token: viewer.token });
  assert.deepEqual(order(await explore(viewer), ids), [sameTag.id, unrelated.id, samePrasad.id]);
});

test("Explore puts a post people engaged with ahead of a quiet one of the same age, and filters by category", async () => {
  const [author, viewer, a, b, c] = [await member("Poet"), await member("Looker"), await member("A"), await member("B"), await member("C")];
  const loved = await write(author, "a post people love", { category: "devotion" });
  const quiet = await write(author, "a quiet post", { category: "devotion" });
  const other = await write(author, "a darshan post", { category: "darshan" });
  for (const who of [a, b, c]) await api("PUT", `/posts/${loved.id}/like`, { token: who.token });
  await api("POST", `/posts/${loved.id}/comments`, { token: a.token, body: { body: "Jai" } });
  assert.deepEqual(order(await explore(viewer), [loved.id, quiet.id]), [loved.id, quiet.id]);

  const devotion = await explore(viewer, "?category=devotion");
  assert.ok(devotion.length > 0 && devotion.every((p) => p.category === "devotion"));
  assert.deepEqual(order(devotion, [loved.id, quiet.id, other.id]), [loved.id, quiet.id]);
  assert.ok((await explore(viewer, "?category=not-a-category")).some((p) => p.id === other.id), "an unknown category is ignored");
});

test("Explore never shows a removed post, a post hidden for review, or a temple's post to someone who does not follow it", async () => {
  const [author, viewer, r1, r2, r3] = [await member("Writer"), await member("Reader"), await member("R1"), await member("R2"), await member("R3")];
  const fine = await write(author, "a fine post");
  const gone = await write(author, "a post its author deletes");
  const flagged = await write(author, "a post three people report");
  await api("DELETE", `/posts/${gone.id}`, { token: author.token });
  for (const who of [r1, r2, r3]) await api("POST", `/posts/${flagged.id}/report`, { token: who.token, body: {} });
  assert.deepEqual(order(await explore(viewer), [fine.id, gone.id, flagged.id]), [fine.id]);

  const all = (await api("GET", "/explore", { token: viewer.token })).body as { type: string; author: { kind: string } }[];
  assert.equal(all.some((p) => p.type === "temple" && p.author.kind === "temple"), false, "the viewer follows no temple");
});

// ---- Search ----

test("search finds devotees by name or @username, temples by name, hashtags by prefix, and posts by text or tag", async () => {
  const [asha, viewer] = [await member("Asha Searchable"), await member("Seeker")];
  const tagged = await write(asha, `evening aarti #${TAG}_find_aarti #${TAG}_find_evening`);
  await write(asha, `more aarti #${TAG}_find_aarti`);
  const worded = await write(asha, "the word quasarflower appears here");
  type Found = { accounts: { id: string; username: string }[]; temples: { id: string }[]; tags: { tag: string; count: number }[]; posts: { id: string }[] };
  const find = async (q: string) => (await api<Found>("GET", `/search?q=${encodeURIComponent(q)}`, { token: viewer.token })).body;

  assert.deepEqual((await find(`${TEST} Asha`)).accounts.map((a) => a.id), [asha.id]);
  assert.deepEqual((await find(`@${asha.username}`)).accounts.map((a) => a.id), [asha.id], "by @username");
  assert.deepEqual((await find(asha.username.slice(0, 9).toUpperCase())).accounts.map((a) => a.id), [asha.id], "by part of it, in any case");
  assert.equal((await find(TEST)).accounts.some((a) => a.id === viewer.id), false, "never the person searching");

  assert.ok((await find("lingaraj")).temples.some((t) => t.id === "lingaraj"));
  assert.ok((await find("ଲିଙ୍ଗରାଜ")).temples.some((t) => t.id === "lingaraj"), "in Odia too");
  assert.deepEqual((await find("en")).temples.filter((t) => t.id === "lingaraj"), [], "the search is over names, not field names");

  assert.deepEqual((await find(`#${TAG}_find`)).tags, [{ tag: `${TAG}_find_aarti`, count: 2 }, { tag: `${TAG}_find_evening`, count: 1 }], "most used first");
  assert.deepEqual((await find(`#${TAG}_find_evening`)).posts.map((p) => p.id), [tagged.id]);
  assert.deepEqual((await find("QuasarFlower")).posts.map((p) => p.id), [worded.id]);
  assert.equal(((await api("GET", `/tags/${TAG}_find_aarti/posts`, { token: viewer.token })).body as unknown[]).length, 2);

  assert.deepEqual(await find("   "), { accounts: [], temples: [], tags: [], posts: [] });
  assert.equal((await api("GET", "/search?q=x")).status, 401);
});

test("followers and following are listed as public profiles, with whether the viewer follows each", async () => {
  const [star, f1, f2, viewer] = [await member("Star"), await member("First"), await member("Second"), await member("Onlooker")];
  for (const who of [f1, f2]) await api("PUT", `/people/${star.id}/follow`, { token: who.token });
  await api("PUT", `/people/${f1.id}/follow`, { token: viewer.token });
  type Listed = { id: string; username: string; is_following: boolean; follower_count: number };
  const followers = (await api<Listed[]>("GET", `/people/${star.id}/followers`, { token: viewer.token })).body;
  assert.deepEqual(followers.map((p) => p.id).sort(), [f1.id, f2.id].sort());
  assert.deepEqual([followers.find((p) => p.id === f1.id)!.is_following, followers.find((p) => p.id === f2.id)!.is_following], [true, false]);
  assert.deepEqual((await api<Listed[]>("GET", `/people/${f1.id}/following`, { token: viewer.token })).body.map((p) => p.id), [star.id]);
  assert.deepEqual((await api("GET", `/people/${star.id}/following`, { token: viewer.token })).body, []);
  assert.equal((await api("GET", `/people/${(await devotee()).id}/followers`, { token: viewer.token })).status, 404);

  // The feed bar: devotees the viewer follows who posted lately.
  await write(f1, "a recent post");
  const bar = (await api("GET", "/feed/bar", { token: viewer.token })).body as { temples: unknown[]; people: { id: string }[] };
  assert.deepEqual([bar.temples, bar.people.map((p) => p.id)], [[], [f1.id]]);
});
