/**
 * Alerts before aarti and live chants (docs/01 section 7).
 *
 * The `notifications` table is the schedule: one row per devotee, ritual and
 * day, holding the moment the alert is due. A delayed queue job is only the
 * timer for a row. When the timer fires the row is checked again, so a changed
 * preference, an unfollowed temple or a removed ritual cancels the alert
 * without having to find and remove the job.
 */
import { ALERTS, JOBS, QUEUES, type Locale } from "../../config/constants.js";
import { asUser, query } from "../../core/db.js";
import { badRequest } from "../../core/errors.js";
import { redis } from "../../core/redis.js";
import { push } from "../../providers/push/index.js";
import { queue } from "../../queues.js";
import { alertText } from "./text.js";

type Localized = { en: string; or?: string; hi?: string };

export interface AlertPrefs {
  enabled: boolean;
  lead_minutes: number;
  /** "HH:MM" in the devotee's own time, or null when quiet hours are off. */
  quiet_start: string | null;
  quiet_end: string | null;
  /** Temples to alert for: the nearest one and any followed ones. */
  temple_ids: string[];
  locale: Locale;
  utc_offset_minutes: number | null;
}
export interface SavePrefsInput extends AlertPrefs { push_token?: string }

export interface UpcomingAlert {
  id: string;
  temple_id: string;
  ritual_type: string;
  title: Localized;
  starts_at: string;
  send_at: string;
  is_mock: boolean;
  /** The alert as it will read, in the devotee's saved language. */
  text: { title: string; body: string };
}

/** The devotee's saved alert choices, or null if they have never saved any. */
export function getPrefs(userId: string): Promise<AlertPrefs | null> {
  return asUser(userId, async (db) => {
    const { rows } = await db.query<AlertPrefs>(
      `select p.enabled, p.lead_minutes, to_char(p.quiet_start, 'HH24:MI') as quiet_start, to_char(p.quiet_end, 'HH24:MI') as quiet_end,
              p.locale, p.utc_offset_minutes,
              coalesce((select array_agg(f.temple_id order by f.temple_id) from user_temple_follows f where f.user_id = p.user_id), '{}') as temple_ids
       from user_notification_prefs p where p.user_id = $1`,
      [userId],
    );
    return rows[0] ?? null;
  });
}

/** Saves the devotee's choices and re-plans their alerts straight away. */
export async function savePrefs(userId: string, input: SavePrefsInput) {
  const templeIds = [...new Set(input.temple_ids)];
  const known = await query("select 1 from temples where id = any($1::text[])", [templeIds]);
  if (known.rowCount !== templeIds.length) throw badRequest("One of the temples is not known.");

  await asUser(userId, async (db) => {
    await db.query(
      `insert into user_notification_prefs (user_id, enabled, lead_minutes, quiet_start, quiet_end, locale, utc_offset_minutes, push_token)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       on conflict (user_id) do update set
         enabled = excluded.enabled, lead_minutes = excluded.lead_minutes,
         quiet_start = excluded.quiet_start, quiet_end = excluded.quiet_end,
         locale = excluded.locale, utc_offset_minutes = excluded.utc_offset_minutes,
         push_token = coalesce(excluded.push_token, user_notification_prefs.push_token), updated_at = now()`,
      [userId, input.enabled, input.lead_minutes, input.quiet_start, input.quiet_end, input.locale, input.utc_offset_minutes, input.push_token ?? null],
    );
    await db.query("delete from user_temple_follows where user_id = $1 and temple_id <> all($2::text[])", [userId, templeIds]);
    await db.query(
      "insert into user_temple_follows (user_id, temple_id) select $1::uuid, unnest($2::text[]) on conflict do nothing",
      [userId, templeIds],
    );
  });

  await planAlerts(userId);
  return { prefs: await getPrefs(userId), upcoming: await upcoming(userId) };
}

/** The devotee's alerts that are planned and not yet sent, soonest first. */
export function upcoming(userId: string): Promise<UpcomingAlert[]> {
  return asUser(userId, async (db) => {
    const { rows } = await db.query<Omit<UpcomingAlert, "text"> & { temple_name: Localized; locale: Locale; lead_minutes: number }>(
      `select n.id, r.temple_id, r.ritual_type, r.title, r.is_mock, n.scheduled_at as send_at,
              ((split_part(n.ref_id, '@', 2)::date + r.starts_at_local) at time zone $2) as starts_at,
              t.name as temple_name, p.locale, p.lead_minutes
       from notifications n
       join temple_ritual_schedules r on r.id::text = split_part(n.ref_id, '@', 1)
       join temples t on t.id = r.temple_id
       join user_notification_prefs p on p.user_id = n.user_id
       where n.user_id = $1 and n.type = $3 and n.sent_at is null and n.scheduled_at > now()
       order by n.scheduled_at
       limit $4`,
      [userId, ALERTS.timeZone, ALERTS.type, ALERTS.upcomingLimit],
    );
    // The same wording the worker sends, so a notification shown by the phone reads exactly as a pushed one would.
    return rows.map(({ temple_name, locale, lead_minutes, ...alert }) => ({
      ...alert,
      text: alertText(locale, {
        ritual: alert.title[locale] ?? alert.title.en, temple: temple_name[locale] ?? temple_name.en, minutes: lead_minutes, sample: alert.is_mock,
      }),
    }));
  });
}

/**
 * Brings the planned alerts in line with the ritual times and everyone's
 * choices, for the next ALERTS.planAheadHours. Safe to run at any time and any
 * number of times: it adds what is missing, moves what has changed and removes
 * what is no longer wanted. Pass a user id to re-plan one devotee only.
 *
 * An alert that would fall inside the devotee's quiet hours is not planned at
 * all (dropped, never delayed).
 */
export async function planAlerts(userId?: string) {
  const who = userId ?? null;
  const days = Math.ceil(ALERTS.planAheadHours / 24) + 1;
  const { rows: [counts] } = await query<{ removed: string; changed: string }>(
    `with desired as (
       select p.user_id, r.id::text || '@' || d.day::text as ref_id, x.send_at
       from user_notification_prefs p
       join user_temple_follows f on f.user_id = p.user_id
       join temple_ritual_schedules r on r.temple_id = f.temple_id
       cross join lateral (select (now() at time zone $1)::date + g as day from generate_series(0, $6::int) g) d
       cross join lateral (select ((d.day + r.starts_at_local) at time zone $1) - make_interval(mins => p.lead_minutes) as send_at) x
       cross join lateral (
         select coalesce((x.send_at at time zone 'UTC') + make_interval(mins => p.utc_offset_minutes), x.send_at at time zone $1)::time as local_time
       ) q
       where p.enabled
         and ($3::uuid is null or p.user_id = $3)
         and extract(dow from d.day)::int = any (r.days_of_week)
         and x.send_at > now() and x.send_at <= now() + make_interval(hours => $2::int)
         and not coalesce(
           case when p.quiet_start <= p.quiet_end
                then q.local_time >= p.quiet_start and q.local_time < p.quiet_end
                else q.local_time >= p.quiet_start or q.local_time < p.quiet_end end,
           false)
     ), removed as (
       delete from notifications n
       where n.type = $4 and n.sent_at is null and n.scheduled_at > now()
         and ($3::uuid is null or n.user_id = $3)
         and not exists (select 1 from desired d where d.user_id = n.user_id and d.ref_id = n.ref_id)
       returning 1
     ), upserted as (
       insert into notifications (user_id, ref_type, ref_id, type, scheduled_at)
       select user_id, $5::text, ref_id, $4::text, send_at from desired
       on conflict (user_id, ref_id, type) do update set scheduled_at = excluded.scheduled_at
         where notifications.sent_at is null and notifications.scheduled_at is distinct from excluded.scheduled_at
       returning 1
     )
     select (select count(*) from removed) as removed, (select count(*) from upserted) as changed`,
    [ALERTS.timeZone, ALERTS.planAheadHours, who, ALERTS.type, ALERTS.refType, days],
  );

  // One timer per planned alert. The job id carries the due time, so adding a
  // timer that already exists does nothing and a moved alert gets a new one.
  const { rows: due } = await query<{ id: string; scheduled_at: Date }>(
    `select id, scheduled_at from notifications
     where type = $1 and sent_at is null and scheduled_at > now() and scheduled_at <= now() + make_interval(hours => $2::int)
       and ($3::uuid is null or user_id = $3)`,
    [ALERTS.type, ALERTS.planAheadHours, who],
  );
  if (due.length > 0) {
    await queue(QUEUES.notifications).addBulk(due.map((row) => {
      const at = row.scheduled_at.getTime();
      return {
        name: JOBS.sendAlert,
        data: { id: row.id, at },
        opts: {
          jobId: `${row.id}-${at}`,
          delay: Math.max(0, at - Date.now()),
          attempts: ALERTS.sendAttempts,
          backoff: { type: "fixed", delay: ALERTS.sendRetryDelayMs },
          removeOnComplete: true,
          removeOnFail: { age: ALERTS.dedupTtlSeconds },
        },
      };
    }));
  }
  return { removed: Number(counts.removed), changed: Number(counts.changed), planned: due.length };
}

export type SendOutcome = "sent" | "cancelled" | "rescheduled" | "late" | "stream_unavailable" | "duplicate";

/**
 * Sends one alert when its timer fires. `at` is the due time the timer was set
 * for; everything is read again here, so the alert goes out only if it is
 * still wanted.
 */
export async function sendAlert(id: string, at: number): Promise<SendOutcome> {
  const { rows: [row] } = await query<{
    user_id: string; ref_id: string; scheduled_at: Date; starts_at: Date; locale: Locale; push_token: string | null;
    title: Localized; temple_id: string; temple_name: Localized; is_mock: boolean; stream_down: boolean;
  }>(
    `select n.user_id, n.ref_id, n.scheduled_at, p.locale, p.push_token, r.title, r.is_mock, r.temple_id, t.name as temple_name,
            ((split_part(n.ref_id, '@', 2)::date + r.starts_at_local) at time zone $3) as starts_at,
            coalesce((select bool_and(d.state = 'unavailable') from darshan_schedules d where d.youtube_source_id = r.youtube_source_id), false) as stream_down
     from notifications n
     join user_notification_prefs p on p.user_id = n.user_id and p.enabled
     join temple_ritual_schedules r on r.id::text = split_part(n.ref_id, '@', 1)
     join user_temple_follows f on f.user_id = n.user_id and f.temple_id = r.temple_id
     join temples t on t.id = r.temple_id
     where n.id = $1 and n.type = $2 and n.sent_at is null`,
    [id, ALERTS.type, ALERTS.timeZone],
  );
  if (!row) return "cancelled"; // alerts turned off, temple unfollowed, ritual removed, or already sent
  if (row.scheduled_at.getTime() !== at) return "rescheduled"; // a newer timer owns this alert
  if (Date.now() - at > ALERTS.maxLateSeconds * 1000) return "late";
  if (row.stream_down) return "stream_unavailable";

  const key = `${ALERTS.dedupKeyPrefix}${row.user_id}:${row.ref_id}`;
  if ((await redis.set(key, "1", "EX", ALERTS.dedupTtlSeconds, "NX")) !== "OK") return "duplicate";
  try {
    const minutes = Math.max(1, Math.round((row.starts_at.getTime() - Date.now()) / 60_000));
    const text = alertText(row.locale, {
      ritual: row.title[row.locale] ?? row.title.en,
      temple: row.temple_name[row.locale] ?? row.temple_name.en,
      minutes,
      sample: row.is_mock,
    });
    await push.send({ userId: row.user_id, token: row.push_token, ...text, deepLink: ALERTS.deepLink(row.temple_id) });
  } catch (error) {
    await redis.del(key); // not sent: let the retry through
    throw error;
  }
  await query("update notifications set sent_at = now() where id = $1", [id]);
  return "sent";
}

/** Deletes alert rows older than ALERTS.keepDays. */
export async function pruneAlerts() {
  const { rowCount } = await query(
    "delete from notifications where type = $1 and scheduled_at < now() - make_interval(days => $2::int)",
    [ALERTS.type, ALERTS.keepDays],
  );
  return rowCount ?? 0;
}
