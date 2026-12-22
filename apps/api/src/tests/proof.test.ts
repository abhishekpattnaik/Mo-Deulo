import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { env } from "../config/env.js";
import { api, cleanUp, devotee, oneSeatSlot, staff, TEST } from "./helpers.js";

after(cleanUp);

let lingaraj: string, chandi: string;
before(async () => { [lingaraj, chandi] = await Promise.all([staff("trust.lingaraj"), staff("trust.chandi")]); });

/** A one-pixel PNG. */
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const photo = { content_type: "image/png", data_base64: PIXEL };

test("a trust completes a ritual and attaches a photo; the devotee sees the verified time, the priest and the photo", async () => {
  const me = await devotee();
  const { body } = await api("POST", "/bookings/reserve", {
    token: me.token, body: { seva_id: "lingaraj-archana", slot_id: await oneSeatSlot("lingaraj-archana"), devotee_name: `${TEST} devotee` },
  });
  const id = body.booking.id;
  await api("POST", `/bookings/${id}/pay`, { token: me.token, body: {} });
  const step = (action: string, extra: object = {}) => api("POST", `/staff/bookings/${id}/fulfilment`, { token: lingaraj, body: { action, ...extra } });

  // A photo cannot be attached before the ritual is marked completed.
  assert.equal((await api("POST", `/staff/bookings/${id}/proof`, { token: lingaraj, body: photo })).status, 409);

  assert.equal((await step("accept")).status, 200);
  assert.equal((await step("assign", { pandit_id: "pandit-1" })).status, 200);
  const done = await step("complete");
  assert.equal(done.body.fulfilment_status, "completed");
  assert.equal(done.body.has_proof, false);

  // Another temple's trust cannot attach a photo; a file that is not an image is refused.
  assert.equal((await api("POST", `/staff/bookings/${id}/proof`, { token: chandi, body: photo })).status, 403);
  assert.equal((await api("POST", `/staff/bookings/${id}/proof`, { token: lingaraj, body: { content_type: "application/pdf", data_base64: PIXEL } })).status, 400);

  const attached = await api("POST", `/staff/bookings/${id}/proof`, { token: lingaraj, body: photo });
  assert.equal(attached.status, 200);
  assert.equal(attached.body.has_proof, true);

  const mine = await api("GET", `/bookings/${id}`, { token: me.token });
  assert.equal(mine.body.fulfilment_status, "completed");
  assert.ok(mine.body.proof.verified_at, "the verified time is recorded");
  assert.match(mine.body.proof.pandit_name, /Mishra/, "the priest who performed it is named");
  assert.match(mine.body.proof.media_url, /\/object\/sign\/.+token=/, "the photo is given as a short-lived signed link");
  assert.ok(mine.body.fulfilment_events.every((e: Record<string, unknown>) => !("proof_media_url" in e)), "the stored path is not exposed");

  // The link really serves the photo (fetched here through the storage service's address inside Docker).
  const internal = mine.body.proof.media_url.replace(env.SUPABASE_STORAGE_PUBLIC_URL, env.SUPABASE_STORAGE_URL);
  const image = await fetch(internal);
  assert.equal(image.status, 200);
  assert.equal(Buffer.from(await image.arrayBuffer()).toString("base64"), PIXEL);

  // The same link is in the devotee's list of bookings, and nobody else can open the booking.
  const list = await api("GET", "/bookings", { token: me.token });
  assert.match(list.body[0].proof.media_url, /\/object\/sign\//);
  assert.equal((await api("GET", `/bookings/${id}`, { token: (await devotee()).token })).status, 404);
});
