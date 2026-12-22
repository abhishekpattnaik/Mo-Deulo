import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { env } from "../config/env.js";
import { pool } from "../core/db.js";
import { api, cleanUp, devotee, staff, TEST } from "./helpers.js";

/** A one-pixel PNG. */
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const photo = (caption?: string) => ({ content_type: "image/png", data_base64: PIXEL, ...(caption ? { caption: { en: caption } } : {}) });
const TEMPLE = "cuttack-chandi";

let chandi: string, lingaraj: string, admin: string;
let original: { name: object; deity: object; tagline: object; about: object | null };
const added: string[] = [];

before(async () => {
  [chandi, lingaraj, admin] = await Promise.all([staff("trust.chandi"), staff("trust.lingaraj"), staff("admin")]);
  original = (await api("GET", `/staff/temples/${TEMPLE}`, { token: chandi })).body;
});

// Whatever happens, the temple is put back as it was and the test photos are removed.
after(async () => {
  for (const id of added) await api("DELETE", `/staff/temple-photos/${id}`, { token: admin });
  await pool.query("update temples set name = $2, deity = $3, tagline = $4, about = $5 where id = $1",
    [TEMPLE, JSON.stringify(original.name), JSON.stringify(original.deity), JSON.stringify(original.tagline), original.about ? JSON.stringify(original.about) : null]);
  await cleanUp();
});

const publicTemple = async () => ((await api("GET", "/temples")).body as { id: string; name: { en: string }; about?: { en: string }; cover_url: string | null; photos: { id: string; url: string; is_cover: boolean; caption: { en: string } | null }[] }[]).find((t) => t.id === TEMPLE)!;

test("a trust edits its own temple's details, and devotees see the change", async () => {
  const details = { name: { en: `${TEST} Chandi`, or: "ଚଣ୍ଡୀ" }, deity: { en: "Maa Chandi" }, tagline: { en: "Cuttack" }, about: { en: "An old temple on the bank of the Mahanadi." } };
  const saved = await api("PUT", `/staff/temples/${TEMPLE}`, { token: chandi, body: details });
  assert.equal(saved.status, 200);
  const seen = await publicTemple();
  assert.equal(seen.name.en, `${TEST} Chandi`);
  assert.equal(seen.about?.en, "An old temple on the bank of the Mahanadi.");

  // Another temple's trust and a devotee are refused; a nameless temple is rejected.
  assert.equal((await api("PUT", `/staff/temples/${TEMPLE}`, { token: lingaraj, body: details })).status, 403);
  assert.equal((await api("GET", `/staff/temples/${TEMPLE}`, { token: lingaraj })).status, 403);
  assert.equal((await api("PUT", `/staff/temples/${TEMPLE}`, { token: (await devotee()).token, body: details })).status, 403);
  assert.equal((await api("PUT", `/staff/temples/${TEMPLE}`, { token: chandi, body: { ...details, name: { en: "" } } })).status, 400);
  // The admin may edit any temple.
  assert.equal((await api("PUT", `/staff/temples/${TEMPLE}`, { token: admin, body: details })).status, 200);
});

test("a trust adds photos, chooses the cover and removes them; devotees get working links", async () => {
  const before = (await publicTemple()).photos.length;

  const first = await api("POST", `/staff/temples/${TEMPLE}/photos`, { token: chandi, body: photo("The main gate") });
  assert.equal(first.status, 201);
  const mine = (first.body.photos as { id: string; caption: { en: string } | null }[]).find((p) => p.caption?.en === "The main gate")!;
  added.push(mine.id);
  const second = await api("POST", `/staff/temples/${TEMPLE}/photos`, { token: chandi, body: photo("The evening lamp") });
  const other = (second.body.photos as { id: string; caption: { en: string } | null }[]).find((p) => p.caption?.en === "The evening lamp")!;
  added.push(other.id);

  let seen = await publicTemple();
  assert.equal(seen.photos.length, before + 2);
  assert.ok(seen.cover_url, "a temple with photos has a cover");

  // The link is a lasting public address and really serves the photo (fetched through the storage service's address inside Docker).
  const mineSeen = seen.photos.find((p) => p.id === mine.id)!;
  assert.match(mineSeen.url, /\/object\/public\/temple-photos\//);
  const image = await fetch(mineSeen.url.replace(env.SUPABASE_STORAGE_PUBLIC_URL, env.SUPABASE_STORAGE_URL));
  assert.equal(image.status, 200);
  assert.equal(Buffer.from(await image.arrayBuffer()).toString("base64"), PIXEL);

  // Choosing a cover moves it: exactly one photo is the cover, and it is listed first.
  await api("PUT", `/staff/temple-photos/${other.id}`, { token: chandi, body: { is_cover: true } });
  seen = await publicTemple();
  assert.deepEqual(seen.photos.filter((p) => p.is_cover).map((p) => p.id), [other.id]);
  assert.equal(seen.photos[0]!.id, other.id);
  assert.equal(seen.cover_url, seen.photos[0]!.url);

  // Another temple's trust cannot touch these photos, and a file that is not an image is refused.
  assert.equal((await api("PUT", `/staff/temple-photos/${mine.id}`, { token: lingaraj, body: { is_cover: true } })).status, 403);
  assert.equal((await api("DELETE", `/staff/temple-photos/${mine.id}`, { token: lingaraj })).status, 403);
  assert.equal((await api("POST", `/staff/temples/${TEMPLE}/photos`, { token: lingaraj, body: photo() })).status, 403);
  assert.equal((await api("POST", `/staff/temples/${TEMPLE}/photos`, { token: chandi, body: { content_type: "application/pdf", data_base64: PIXEL } })).status, 400);

  // Removing the cover hands the cover to the next photo; the file is gone from storage.
  const removedUrl = seen.photos[0]!.url.replace(env.SUPABASE_STORAGE_PUBLIC_URL, env.SUPABASE_STORAGE_URL);
  assert.equal((await fetch(removedUrl)).status, 200);
  await api("DELETE", `/staff/temple-photos/${other.id}`, { token: chandi });
  seen = await publicTemple();
  assert.equal(seen.photos.some((p) => p.id === other.id), false);
  assert.equal(seen.photos.filter((p) => p.is_cover).length, 1);
  assert.notEqual((await fetch(removedUrl)).status, 200, "the removed photo's file is no longer served");
});
