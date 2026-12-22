import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { api, cleanUp, devotee, follow, staff, TEST } from "./helpers.js";

after(cleanUp);

let trust: string;
before(async () => { trust = await staff("trust.lingaraj"); });

const IST_MS = 330 * 60_000;
/** "HH:MM" in India time, `minutes` from now, and the weekday it falls on. */
function clockIn(minutes: number) {
  const at = new Date(Date.now() + minutes * 60_000 + IST_MS);
  return { time: at.toISOString().slice(11, 16), weekday: at.getUTCDay() };
}
const prefs = (over: Record<string, unknown> = {}) => ({
  enabled: true, lead_minutes: 10, quiet_start: null, quiet_end: null, locale: "en", utc_offset_minutes: 330, ...over,
});
const upcoming = async (token: string) =>
  ((await api("GET", "/notifications/upcoming", { token })).body.upcoming as { title: { en: string }; starts_at: string; send_at: string }[])
    .filter((a) => a.title.en.startsWith(TEST));
const ritualAt = (minutes: number, name = "ritual") => {
  const { time, weekday } = clockIn(minutes);
  return { ritual_type: "live_chant", title: { en: `${TEST} ${name}` }, starts_at: time, days_of_week: [weekday] };
};

test("a trust's change to a ritual reaches a follower's alerts at once", async () => {
  const me = await devotee();
  await follow(me.token, "lingaraj");
  assert.equal((await api("PUT", "/notifications/prefs", { token: me.token, body: prefs() })).status, 200);
  assert.equal((await upcoming(me.token)).length, 0);

  const made = await api("POST", "/staff/rituals", { token: trust, body: { temple_id: "lingaraj", ...ritualAt(90) } });
  assert.equal(made.status, 201);
  const [planned] = await upcoming(me.token);
  assert.ok(planned, "the new ritual is planned for the follower");
  assert.equal(Date.parse(planned.starts_at) - Date.parse(planned.send_at), 10 * 60_000, "the alert is due the lead time before the ritual");
  // The alert carries its wording, so the phone can show it as a notification without a push service.
  assert.match((planned as unknown as { text: { title: string; body: string } }).text.title, new RegExp(`${TEST} ritual · Lingaraj Temple`));
  assert.match((planned as unknown as { text: { body: string } }).text.body, /Starts in 10 min/);

  // Moved an hour later: the alert moves with it.
  await api("PUT", `/staff/rituals/${made.body.id}`, { token: trust, body: ritualAt(150) });
  const [moved] = await upcoming(me.token);
  assert.ok(Date.parse(moved.send_at) > Date.parse(planned.send_at) + 30 * 60_000);

  // Removed: the alert goes.
  await api("DELETE", `/staff/rituals/${made.body.id}`, { token: trust });
  assert.equal((await upcoming(me.token)).length, 0);
});

test("changing the lead time, unfollowing and turning alerts off all re-plan", async () => {
  const me = await devotee();
  await follow(me.token, "lingaraj");
  const made = await api("POST", "/staff/rituals", { token: trust, body: { temple_id: "lingaraj", ...ritualAt(120, "lead") } });
  await api("PUT", "/notifications/prefs", { token: me.token, body: prefs({ lead_minutes: 5 }) });
  const [five] = await upcoming(me.token);
  await api("PUT", "/notifications/prefs", { token: me.token, body: prefs({ lead_minutes: 15 }) });
  const [fifteen] = await upcoming(me.token);
  assert.equal(Date.parse(five.send_at) - Date.parse(fifteen.send_at), 10 * 60_000);

  await follow(me.token, "lingaraj", false);
  assert.equal((await upcoming(me.token)).length, 0, "unfollowing removes the alert at once");
  await follow(me.token, "lingaraj");
  assert.equal((await upcoming(me.token)).length, 1, "following again plans it at once");
  await api("PUT", "/notifications/prefs", { token: me.token, body: prefs({ enabled: false }) });
  assert.equal((await upcoming(me.token)).length, 0, "turning alerts off removes the alert");
  await api("DELETE", `/staff/rituals/${made.body.id}`, { token: trust });
});

test("an alert inside quiet hours is dropped, not delayed", async () => {
  const me = await devotee();
  await follow(me.token, "lingaraj");
  const made = await api("POST", "/staff/rituals", { token: trust, body: { temple_id: "lingaraj", ...ritualAt(100, "quiet") } });
  // Quiet hours that cover the moment the alert would be due.
  const quiet = prefs({ quiet_start: clockIn(60).time, quiet_end: clockIn(140).time });
  await api("PUT", "/notifications/prefs", { token: me.token, body: quiet });
  assert.equal((await upcoming(me.token)).length, 0);
  await api("PUT", "/notifications/prefs", { token: me.token, body: prefs() });
  assert.equal((await upcoming(me.token)).length, 1);
  await api("DELETE", `/staff/rituals/${made.body.id}`, { token: trust });
});

test("one devotee never sees another's alerts, and bad settings are refused", async () => {
  const [a, b] = [await devotee(), await devotee()];
  const made = await api("POST", "/staff/rituals", { token: trust, body: { temple_id: "lingaraj", ...ritualAt(110, "private") } });
  await follow(a.token, "lingaraj");
  await api("PUT", "/notifications/prefs", { token: a.token, body: prefs() });
  // b has alerts on but does not follow the temple, so nothing is planned for b.
  await api("PUT", "/notifications/prefs", { token: b.token, body: prefs() });
  assert.equal((await upcoming(a.token)).length, 1);
  assert.equal((await upcoming(b.token)).length, 0);
  assert.equal((await api("PUT", "/notifications/prefs", { token: a.token, body: prefs({ lead_minutes: 7 }) })).status, 400);
  assert.equal((await follow(a.token, "nowhere")).status, 404);
  assert.equal((await api("GET", "/notifications/upcoming")).status, 401);
  await api("DELETE", `/staff/rituals/${made.body.id}`, { token: trust });
});
