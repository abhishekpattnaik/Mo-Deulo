import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { env } from "../config/env.js";
import { asUser } from "../core/db.js";
import { api, cleanUp, devotee, follow, oneSeatSlot, staff, TEST } from "./helpers.js";

after(cleanUp);

let admin: string, trust: string;
before(async () => { [admin, trust] = await Promise.all([staff("admin"), staff("trust.lingaraj")]); });

/** A one-pixel PNG. */
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const image = { content_type: "image/png", data_base64: PIXEL };
const served = async (url: string) => (await fetch(url.replace(env.SUPABASE_STORAGE_PUBLIC_URL, env.SUPABASE_STORAGE_URL))).status;

type Person = Awaited<ReturnType<typeof devotee>>;
/** A username nobody else has. */
const handle = () => `t_${randomUUID().replace(/-/g, "").slice(0, 14)}`;
/** A devotee with a public profile. */
async function member(name: string): Promise<Person> {
  const me = await devotee();
  const made = await api("PUT", "/me/social", { token: me.token, body: { display_name: `${TEST} ${name}`, username: handle() } });
  assert.equal(made.status, 200);
  return me;
}
const post = async (who: Person, body: string, withImage = false) =>
  (await api("POST", "/posts", { token: who.token, body: { body: `${TEST} ${body}`, ...(withImage ? { image } : {}) } })).body as { id: string; image_url: string | null };
type FeedItem = { type: string; id: string; author?: { id: string; display_name: string }; like_count?: number; liked?: boolean; mine?: boolean };
const feedHas = async (who: Person, postId: string) => ((await api("GET", "/feed", { token: who.token })).body as FeedItem[]).some((p) => p.id === postId);

test("a devotee has no public page until they make one, and then only what they chose is on it", async () => {
  const me = await devotee();
  assert.deepEqual((await api("GET", "/me/social", { token: me.token })).body, { profile: null });
  assert.equal((await api("GET", `/people/${me.id}`, { token: (await devotee()).token })).status, 404, "no public page yet");
  assert.equal((await api("POST", "/posts", { token: me.token, body: { body: "hello" } })).status, 409, "posting needs a public profile");
  const username = handle();
  assert.equal((await api("PUT", "/me/social", { token: me.token, body: { display_name: "  ", username } })).status, 400);
  assert.equal((await api("PUT", "/me/social", { token: me.token, body: { display_name: "x", username, city_id: "nowhere" } })).status, 400);
  assert.equal((await api("PUT", "/me/social", { token: me.token, body: { display_name: "x" } })).status, 400, "a username is required");
  for (const bad of ["ab", "has space", "way_too_long_for_a_username_here", "émoji"]) {
    assert.equal((await api("PUT", "/me/social", { token: me.token, body: { display_name: "x", username: bad } })).status, 400, bad);
  }
  assert.equal((await api("PUT", "/me/social", { token: me.token, body: { display_name: "x", username, bio: "b".repeat(151) } })).status, 400, "a bio is at most 150 characters");

  const made = await api("PUT", "/me/social", { token: me.token, body: { display_name: `${TEST} Asha`, username: username.toUpperCase(), bio: "A devotee since childhood.", city_id: "cuttack" } });
  assert.equal(made.status, 200);
  assert.deepEqual(Object.keys(made.body.profile).sort(), [
    "avatar_url", "bio", "city_id", "display_name", "follower_count", "following_count", "id", "is_following", "is_me", "is_mock", "post_count", "temple_count", "username", "verified",
  ], "a public profile has exactly these fields");
  assert.equal(made.body.profile.is_me, true);
  assert.equal(made.body.profile.username, username, "a username is kept in lower case");
  // A username belongs to one devotee; its owner may save their profile again with it.
  const other = await devotee();
  const taken = await api("PUT", "/me/social", { token: other.token, body: { display_name: "Other", username } });
  assert.deepEqual([taken.status, taken.body.error.code], [409, "USERNAME_TAKEN"]);
  assert.equal((await api("PUT", "/me/social", { token: me.token, body: { display_name: `${TEST} Asha`, username } })).status, 200);

  // An avatar is stored, served, and removed.
  const withAvatar = await api("PUT", "/me/social/avatar", { token: me.token, body: image });
  assert.match(withAvatar.body.profile.avatar_url, /\/object\/public\/avatars\//);
  assert.equal(await served(withAvatar.body.profile.avatar_url), 200);
  assert.equal((await api("DELETE", "/me/social/avatar", { token: me.token })).body.profile.avatar_url, null);
  assert.notEqual(await served(withAvatar.body.profile.avatar_url), 200);
  assert.equal((await api("GET", "/me/social")).status, 401);
});

test("PRIVACY: a public profile never carries birth details, family, gotra, Kundli data or bookings", async () => {
  const owner = await devotee();
  // Private data of every kind, each with a value that is easy to search for.
  await api("PUT", "/me/profile", { token: owner.token, body: {
    consent: true, dob: "1987-03-21", birth_time: "04:47", birth_place: "puri",
    family: [{ id: "m-1", name: "Secretmother", gotra: "Secretgotra", rashi: "meena", birthday: "1960-02-02" }],
  } });
  await api("PUT", "/me/routine", { token: owner.token, body: { days: ["2026-11-11"] } });
  await api("PUT", "/me/bookmarks", { token: owner.token, body: { bookmarks: ["secretbookmark"] } });
  await follow(owner.token, "lingaraj");
  const booked = await api("POST", "/bookings/reserve", { token: owner.token, body: {
    seva_id: "lingaraj-archana", slot_id: await oneSeatSlot("lingaraj-archana"), devotee_name: "Secretsankalp", gotra: "Secretgotra",
  } });
  const bookingId = booked.body.booking.id as string;
  await api("PUT", "/me/social", { token: owner.token, body: { display_name: `${TEST} Open`, username: handle(), bio: "Hello.", city_id: "cuttack" } });
  const thought = (await api("POST", "/posts", { token: owner.token, body: { body: `${TEST} a public thought #${TEST.toLowerCase().replace(/-/g, "_")}`, category: "devotion" } })).body as { id: string };

  const visitor = await member("Visitor");
  // The visitor does everything a devotee can do around the owner's page and post.
  await api("PUT", `/people/${owner.id}/follow`, { token: visitor.token });
  await api("PUT", `/posts/${thought.id}/like`, { token: visitor.token });
  await api("PUT", `/posts/${thought.id}/bookmark`, { token: visitor.token });
  await api("POST", `/posts/${thought.id}/comments`, { token: visitor.token, body: { body: "Jai Jagannath" } });
  await api("PUT", `/posts/${thought.id}/like`, { token: owner.token });
  const explored = (await api("GET", "/explore?city_id=cuttack", { token: visitor.token })).body as { id: string; author: { id: string } }[];
  assert.ok(explored.some((p) => p.id === thought.id), "the public post is in Explore");
  const secrets = ["1987-03-21", "04:47", "puri", "Secretmother", "Secretgotra", "meena", "1960-02-02", "2026-11-11", "secretbookmark", "Secretsankalp", bookingId, "dob", "gotra", "birth", "family", "kundli", "booking"];
  const everything = JSON.stringify([
    (await api("GET", `/people/${owner.id}`, { token: visitor.token })).body,
    (await api("GET", `/people?q=${encodeURIComponent(TEST)}`, { token: visitor.token })).body,
    (await api("GET", "/feed", { token: visitor.token })).body,
    // Explore holds everyone's public posts; what matters here is what it says of the owner.
    explored.filter((p) => p.author.id === owner.id),
    (await api("GET", `/search?q=${encodeURIComponent(TEST)}`, { token: visitor.token })).body,
    (await api("GET", `/tags/${TEST.toLowerCase().replace(/-/g, "_")}/posts`, { token: visitor.token })).body,
    (await api("GET", `/posts/${thought.id}`, { token: visitor.token })).body,
    (await api("GET", `/posts/${thought.id}/likes`, { token: visitor.token })).body,
    (await api("GET", `/posts/${thought.id}/comments`, { token: visitor.token })).body,
    (await api("GET", `/people/${owner.id}/followers`, { token: visitor.token })).body,
    (await api("GET", `/people/${owner.id}/following`, { token: visitor.token })).body,
    (await api("GET", `/people/${visitor.id}/following`, { token: visitor.token })).body,
    (await api("GET", "/me/saved", { token: visitor.token })).body,
    (await api("GET", "/me/activity", { token: visitor.token })).body,
    (await api("GET", "/feed/bar", { token: visitor.token })).body,
  ]).toLowerCase();
  assert.ok(everything.includes(thought.id), "the checks below look at real output");
  for (const secret of secrets) assert.equal(everything.includes(secret.toLowerCase()), false, `"${secret}" must not appear in anything public`);

  // What the visitor does get: the chosen fields and a count of followed temples, not which temples.
  const page = (await api("GET", `/people/${owner.id}`, { token: visitor.token })).body;
  assert.equal(page.profile.display_name, `${TEST} Open`);
  assert.equal(page.profile.temple_count, 1);
  const at = everything.indexOf("lingaraj");
  assert.equal(at, -1, `which temples someone follows is not public, but found: …${everything.slice(Math.max(0, at - 160), at + 40)}…`);

  // And the database refuses the visitor's own session every private table.
  for (const table of ["user_profiles", "family_members", "bookings", "payments", "fulfilment_events", "kundli_charts", "routine_log", "user_library_bookmarks", "user_notification_prefs", "temple_follows", "notifications"]) {
    assert.equal(await asUser(visitor.id, async (db) => (await db.query(`select 1 from ${table}`)).rowCount), 0, `${table} shows the visitor nothing of the owner's`);
  }
  // The owner still sees their own.
  assert.equal((await api("GET", "/me/profile", { token: owner.token })).body.profile.dob, "1987-03-21");
});

test("devotees follow and unfollow each other, and are found by name", async () => {
  const [a, b] = [await member("Follower"), await member("Followed")];
  const view = async (viewer: Person, of: Person) => (await api("GET", `/people/${of.id}`, { token: viewer.token })).body.profile;

  assert.equal((await view(a, b)).is_following, false);
  assert.deepEqual((await api("PUT", `/people/${b.id}/follow`, { token: a.token })).body, { user_ids: [b.id] });
  assert.deepEqual((await api("PUT", `/people/${b.id}/follow`, { token: a.token })).body, { user_ids: [b.id] }, "following twice changes nothing");
  assert.equal((await view(a, b)).is_following, true);
  assert.equal((await view(a, b)).follower_count, 1);
  assert.equal((await view(b, a)).following_count, 1);
  assert.equal((await view(b, a)).is_following, false, "following is one-way");
  assert.deepEqual((await api("GET", "/me/following", { token: a.token })).body, { user_ids: [b.id] });

  assert.deepEqual((await api("DELETE", `/people/${b.id}/follow`, { token: a.token })).body, { user_ids: [] });
  assert.equal((await view(a, b)).follower_count, 0);

  assert.equal((await api("PUT", `/people/${a.id}/follow`, { token: a.token })).status, 400, "nobody follows themselves");
  assert.equal((await api("PUT", `/people/${(await devotee()).id}/follow`, { token: a.token })).status, 404, "someone without a public page cannot be followed");
  assert.equal((await api("PUT", `/people/${b.id}/follow`)).status, 401);

  const found = (await api("GET", `/people?q=${encodeURIComponent(`${TEST} Followed`)}`, { token: a.token })).body as { id: string }[];
  assert.deepEqual(found.map((p) => p.id), [b.id]);
  const all = (await api("GET", `/people?q=${encodeURIComponent(TEST)}`, { token: a.token })).body as { id: string }[];
  assert.equal(all.some((p) => p.id === a.id), false, "a search never lists the person searching");
});

test("posts: written, shown to followers in one feed with temple posts, liked, and deleted by their author only", async () => {
  const [author, reader, stranger] = [await member("Author"), await member("Reader"), await member("Stranger")];
  await api("PUT", `/people/${author.id}/follow`, { token: reader.token });
  await follow(reader.token, "lingaraj");
  const templePost = await api("POST", "/staff/feed", { token: trust, body: { temple_id: "lingaraj", kind: "announcement", title: { en: `${TEST} temple post` }, body: { en: "Text." } } });

  const mine = await post(author, "first post", true);
  assert.match(mine.image_url!, /\/object\/public\/post-images\//);
  assert.equal(await served(mine.image_url!), 200);
  assert.equal((await api("POST", "/posts", { token: author.token, body: { body: "x".repeat(1001) } })).status, 400);
  assert.equal((await api("POST", "/posts", { token: author.token, body: { body: "   " } })).status, 400);

  // One feed: the reader sees the followed devotee's post and the followed temple's post, each marked with its type.
  const feed = (await api("GET", "/feed", { token: reader.token })).body as FeedItem[];
  const seen = feed.find((p) => p.id === mine.id)!;
  assert.equal(seen.type, "devotee");
  assert.equal(seen.author!.display_name, `${TEST} Author`);
  assert.equal(seen.mine, false);
  assert.equal(feed.find((p) => p.id === templePost.body.id)!.type, "temple");
  assert.equal(await feedHas(author, mine.id), true, "the author sees their own post");
  assert.equal(await feedHas(stranger, mine.id), false, "someone who does not follow the author does not");
  // But the post is on the author's page for any signed-in visitor.
  assert.ok(((await api("GET", `/people/${author.id}`, { token: stranger.token })).body.posts as FeedItem[]).some((p) => p.id === mine.id));

  // Likes: counted once per devotee, and undone.
  const liked = await api("PUT", `/posts/${mine.id}/like`, { token: reader.token });
  assert.deepEqual([liked.body.like_count, liked.body.liked], [1, true]);
  assert.equal((await api("PUT", `/posts/${mine.id}/like`, { token: reader.token })).body.like_count, 1, "liking twice counts once");
  assert.equal((await api("PUT", `/posts/${mine.id}/like`, { token: stranger.token })).body.like_count, 2);
  assert.equal((await api("DELETE", `/posts/${mine.id}/like`, { token: reader.token })).body.like_count, 1);

  // Unfollowing takes the post out of the reader's feed.
  await api("DELETE", `/people/${author.id}/follow`, { token: reader.token });
  assert.equal(await feedHas(reader, mine.id), false);

  // Only the author can delete it; the image goes with it.
  assert.equal((await api("DELETE", `/posts/${mine.id}`, { token: reader.token })).status, 404);
  assert.equal((await api("DELETE", `/posts/${mine.id}`, { token: author.token })).status, 200);
  assert.equal(await feedHas(author, mine.id), false);
  assert.notEqual(await served(mine.image_url!), 200);
  assert.equal((await api("PUT", `/posts/${mine.id}/like`, { token: reader.token })).status, 404);
});

test("reports: filed by devotees, reviewed by an admin, who removes the post or leaves it up", async () => {
  const [author, reader, r2, r3] = [await member("Reported"), await member("Reporter"), await member("Second"), await member("Third")];
  await api("PUT", `/people/${author.id}/follow`, { token: reader.token });
  const bad = await post(author, "a post someone objects to", true);
  const queue = async () => ((await api("GET", "/staff/reports", { token: admin })).body as { post_id: string; report_count: number; reasons: string[]; author_name: string }[]).find((r) => r.post_id === bad.id);

  assert.equal((await api("POST", `/posts/${bad.id}/report`, { token: author.token, body: {} })).status, 400, "an author cannot report their own post");
  assert.equal((await api("POST", `/posts/${bad.id}/report`, { token: reader.token, body: { reason: "Not devotional" } })).status, 200);
  assert.equal((await api("POST", `/posts/${bad.id}/report`, { token: reader.token, body: { reason: "Again" } })).status, 200);
  const one = await queue();
  assert.equal(one!.report_count, 1, "the same devotee reporting twice counts once");
  assert.deepEqual(one!.reasons, ["Not devotional"]);
  assert.equal(one!.author_name, `${TEST} Reported`);
  assert.equal(JSON.stringify((await api("GET", "/staff/reports", { token: admin })).body).includes(reader.id), false, "the queue never names who reported");

  // Only an admin reaches the queue.
  assert.equal((await api("GET", "/staff/reports", { token: trust })).status, 403);
  assert.equal((await api("GET", "/staff/reports", { token: reader.token })).status, 403);
  assert.equal((await api("POST", `/staff/reports/${bad.id}/decision`, { token: trust, body: { action: "remove" } })).status, 403);
  assert.equal((await api("POST", `/staff/reports/${bad.id}/decision`, { token: admin, body: { action: "burn" } })).status, 400);

  // Three open reports hide the post from everyone but its author until it is reviewed.
  assert.equal(await feedHas(reader, bad.id), true);
  await api("POST", `/posts/${bad.id}/report`, { token: r2.token, body: {} });
  await api("POST", `/posts/${bad.id}/report`, { token: r3.token, body: {} });
  assert.equal(await feedHas(reader, bad.id), false, "hidden while it waits for review");
  assert.equal(await feedHas(author, bad.id), true, "its author still sees it");

  // Dismissed: the post is back and out of the queue.
  await api("POST", `/staff/reports/${bad.id}/decision`, { token: admin, body: { action: "dismiss" } });
  assert.equal(await feedHas(reader, bad.id), true);
  assert.equal(await queue(), undefined);

  // Reported afresh and removed: gone for everyone, its image deleted, and out of the queue.
  const fresh = await member("Fourth");
  await api("POST", `/posts/${bad.id}/report`, { token: fresh.token, body: { reason: "Spam" } });
  assert.equal((await queue())!.report_count, 1);
  assert.equal((await api("POST", `/staff/reports/${bad.id}/decision`, { token: admin, body: { action: "remove" } })).status, 200);
  assert.equal(await feedHas(reader, bad.id), false);
  assert.equal(await feedHas(author, bad.id), false);
  assert.equal(((await api("GET", `/people/${author.id}`, { token: reader.token })).body.posts as FeedItem[]).some((p) => p.id === bad.id), false);
  assert.notEqual(await served(bad.image_url!), 200);
  assert.equal(await queue(), undefined);
  assert.equal((await api("POST", `/staff/reports/${bad.id}/decision`, { token: admin, body: { action: "remove" } })).status, 404, "already removed");
});

test("the database holds the same lines: nobody posts, deletes, likes or follows as someone else, or reads another's reports", async () => {
  const [a, b] = [await member("Alpha"), await member("Beta")];
  const mine = await post(a, "alpha's post");
  await api("POST", `/posts/${mine.id}/report`, { token: b.token, body: { reason: "x" } });
  const as = (who: Person, sql: string, params: unknown[] = []) => asUser(who.id, (db) => db.query(sql, params));

  await assert.rejects(as(b, "insert into user_posts (user_id, body) values ($1, 'forged')", [a.id]), /row-level security/);
  assert.equal((await as(b, "delete from user_posts where id = $1", [mine.id])).rowCount, 0, "another's post cannot be deleted");
  await assert.rejects(as(b, "update user_posts set body = 'edited' where id = $1", [mine.id]), /permission denied/);
  await assert.rejects(as(b, "insert into post_likes (post_id, user_id) values ($1, $2)", [mine.id, a.id]), /row-level security/);
  await assert.rejects(as(b, "insert into user_follows (follower_id, followee_id) values ($1, $2)", [a.id, b.id]), /row-level security/);
  await assert.rejects(as(b, "update public_profiles set display_name = 'hijacked' where user_id = $1 returning 1", [a.id]).then((r) => { if (r.rowCount === 0) throw new Error("row-level security: no row"); }), /row-level security/);
  assert.equal((await as(a, "select 1 from post_reports")).rowCount, 0, "an author cannot see who reported them");
  assert.equal((await as(b, "select 1 from post_reports")).rowCount, 1, "a reporter sees their own report");
  await assert.rejects(as(b, "update post_reports set status = 'dismissed'"), /permission denied/);
  // Comments: written and deleted only as oneself, never edited.
  await api("POST", `/posts/${mine.id}/comments`, { token: a.token, body: { body: "alpha's comment" } });
  await assert.rejects(as(b, "insert into post_comments (post_id, user_id, body) values ($1, $2, 'forged')", [mine.id, a.id]), /row-level security/);
  assert.equal((await as(b, "delete from post_comments where post_id = $1", [mine.id])).rowCount, 0, "another's comment cannot be deleted");
  await assert.rejects(as(b, "update post_comments set body = 'edited'"), /permission denied/);
  // Saved posts are private, and activity is read only by the devotee it is for and written by nobody.
  await api("PUT", `/posts/${mine.id}/bookmark`, { token: a.token });
  await api("PUT", `/posts/${mine.id}/like`, { token: b.token });
  assert.equal((await as(b, "select 1 from post_bookmarks")).rowCount, 0, "what someone saved is theirs alone");
  await assert.rejects(as(b, "insert into post_bookmarks (post_id, user_id) values ($1, $2)", [mine.id, a.id]), /row-level security/);
  assert.equal((await as(a, "select 1 from social_notifications")).rowCount, 1, "the author reads their own activity");
  assert.equal((await as(b, "select 1 from social_notifications")).rowCount, 0, "and nobody else's");
  await assert.rejects(as(b, "insert into social_notifications (user_id, kind) values ($1, 'follow')", [a.id]), /permission denied/);
  await assert.rejects(as(a, "update social_notifications set read_at = null"), /permission denied/);
  await assert.rejects(as(b, "insert into post_images (post_id, position, path) values ($1, 0, 'x')", [mine.id]), /permission denied/);
  // What is meant to be public is readable.
  assert.equal((await as(b, "select 1 from user_posts where id = $1", [mine.id])).rowCount, 1);
  assert.equal((await as(b, "select 1 from public_profiles where user_id = $1", [a.id])).rowCount, 1);
});

test("removing a public profile takes the page, the posts and the follows with it", async () => {
  const [leaver, fan] = [await member("Leaver"), await member("Fan")];
  await api("PUT", `/people/${leaver.id}/follow`, { token: fan.token });
  const last = await post(leaver, "last post", true);
  assert.deepEqual((await api("DELETE", "/me/social", { token: leaver.token })).body, { profile: null });
  assert.equal((await api("GET", `/people/${leaver.id}`, { token: fan.token })).status, 404);
  assert.deepEqual((await api("GET", "/me/following", { token: fan.token })).body, { user_ids: [] });
  assert.equal(await feedHas(fan, last.id), false);
  assert.notEqual(await served(last.image_url!), 200);
});
