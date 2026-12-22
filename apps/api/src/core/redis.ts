import { randomUUID } from "node:crypto";
import { Redis } from "ioredis";
import { env } from "../config/env.js";

/** BullMQ needs maxRetriesPerRequest disabled on its connections. */
export const createRedis = () => new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
export const redis = createRedis();

const RELEASE = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Short exclusive lock. Returns null if it could not be taken after the
 * retries; otherwise a function that releases it (only if still ours).
 */
export async function acquireLock(key: string, ttlMs: number, retries: number, retryDelayMs: number) {
  const token = randomUUID();
  for (let attempt = 0; attempt <= retries; attempt++) {
    if ((await redis.set(key, token, "PX", ttlMs, "NX")) === "OK") {
      return () => redis.eval(RELEASE, 1, key, token).then(() => undefined);
    }
    await sleep(retryDelayMs);
  }
  return null;
}
