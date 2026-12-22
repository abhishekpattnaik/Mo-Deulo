/** Background jobs: same codebase as the API, started with a different command. */
import { Worker } from "bullmq";
import { ALERTS, BOOKING, JOBS, QUEUES, YOUTUBE } from "./config/constants.js";
import { env } from "./config/env.js";
import { query } from "./core/db.js";
import { createRedis } from "./core/redis.js";
import { seed } from "./db/seed.js";
import { expireHolds } from "./modules/bookings/service.js";
import { planAlerts, pruneAlerts, sendAlert } from "./modules/notifications/service.js";
import { push } from "./providers/push/index.js";
import { youtube } from "./providers/youtube/index.js";
import { queue } from "./queues.js";

const EVERY_DAY_MS = 24 * 60 * 60 * 1000;

const jobs: Record<string, () => Promise<unknown>> = {
  /** Fail bookings whose payment hold has ended and give their places back. */
  async "expire-holds"() {
    const n = await expireHolds();
    if (n > 0) console.log(`[worker] expired ${n} unpaid booking(s)`);
  },
  /** Keep the rolling windows (Panji days, bookable slots) ahead of today. */
  async "top-up-sample-data"() {
    if (env.SEED_SAMPLE_DATA) await seed((m) => console.log(`[worker] ${m}`));
  },
  /** Ask the live-video provider about each approved channel and update darshan states. */
  async "poll-darshan"() {
    const { rows } = await query<{ id: string; channel_id: string }>("select id, channel_id from youtube_sources where status = 'approved'");
    for (const source of rows) {
      const status = await youtube.channelStatus(source.channel_id);
      if (!status) continue; // unknown: keep the last known state
      // The channel's own live page is kept as the fallback, for when the video cannot be shown in the app.
      await query(
        "update darshan_schedules set state = $2, current_video_id = $3, fallback_url = $4, updated_at = now() where youtube_source_id = $1",
        [source.id, status.state, status.videoId ?? null, YOUTUBE.channelLiveUrl(source.channel_id)],
      );
    }
  },
  /** Plan the alerts before aarti and live chants for the hours ahead, and clear out old ones. */
  async [JOBS.planAlerts]() {
    const plan = await planAlerts();
    const pruned = await pruneAlerts();
    if (plan.changed || plan.removed || pruned) {
      console.log(`[worker] alerts: ${plan.changed} planned or moved, ${plan.removed} removed, ${pruned} old deleted, ${plan.planned} waiting`);
    }
  },
};

const maintenance = queue(QUEUES.maintenance);
await maintenance.upsertJobScheduler("expire-holds", { every: BOOKING.expirySweepSeconds * 1000 }, { name: "expire-holds" });
await maintenance.upsertJobScheduler("top-up-sample-data", { every: EVERY_DAY_MS }, { name: "top-up-sample-data" });
await maintenance.upsertJobScheduler("poll-darshan", { every: env.YOUTUBE_POLL_SECONDS * 1000 }, { name: "poll-darshan" });

await maintenance.upsertJobScheduler(JOBS.planAlerts, { every: ALERTS.planEverySeconds * 1000 }, { name: JOBS.planAlerts });

/** One job per planned alert, delayed until the alert is due. */
new Worker<{ id: string; at: number }>(QUEUES.notifications, async (job) => {
  const outcome = await sendAlert(job.data.id, job.data.at);
  if (outcome !== "sent") console.log(`[worker] alert ${job.data.id} not sent: ${outcome}`);
}, { connection: createRedis() })
  .on("failed", (job, error) => console.error(`[worker] ${job?.name} failed: ${error.message}`));

new Worker(QUEUES.maintenance, async (job) => jobs[job.name]?.(), { connection: createRedis() })
  .on("failed", (job, error) => console.error(`[worker] ${job?.name} failed: ${error.message}`));

console.log(`[worker] running | live video=${youtube.name} | push=${push.name}`);
