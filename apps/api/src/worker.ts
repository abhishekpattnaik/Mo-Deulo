/** Background jobs: same codebase as the API, started with a different command. */
import { Worker } from "bullmq";
import { BOOKING, QUEUES } from "./config/constants.js";
import { env } from "./config/env.js";
import { query } from "./core/db.js";
import { createRedis } from "./core/redis.js";
import { seed } from "./db/seed.js";
import { expireHolds } from "./modules/bookings/service.js";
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
      await query(
        "update darshan_schedules set state = $2, current_video_id = $3, updated_at = now() where youtube_source_id = $1",
        [source.id, status.state, status.videoId ?? null],
      );
    }
  },
};

const maintenance = queue(QUEUES.maintenance);
await maintenance.upsertJobScheduler("expire-holds", { every: BOOKING.expirySweepSeconds * 1000 }, { name: "expire-holds" });
await maintenance.upsertJobScheduler("top-up-sample-data", { every: EVERY_DAY_MS }, { name: "top-up-sample-data" });
await maintenance.upsertJobScheduler("poll-darshan", { every: env.YOUTUBE_POLL_SECONDS * 1000 }, { name: "poll-darshan" });

new Worker(QUEUES.maintenance, async (job) => jobs[job.name]?.(), { connection: createRedis() })
  .on("failed", (job, error) => console.error(`[worker] ${job?.name} failed: ${error.message}`));

console.log(`[worker] running | live video=${youtube.name}`);
