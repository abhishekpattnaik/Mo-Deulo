import { Queue } from "bullmq";
import { QUEUES } from "./config/constants.js";
import { createRedis } from "./core/redis.js";

/** Queues are created lazily so the API process only opens the ones it uses. */
const cache = new Map<string, Queue>();
export function queue(name: (typeof QUEUES)[keyof typeof QUEUES]): Queue {
  let q = cache.get(name);
  if (!q) {
    q = new Queue(name, { connection: createRedis() });
    cache.set(name, q);
  }
  return q;
}
