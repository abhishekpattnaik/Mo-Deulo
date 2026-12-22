import cors from "@fastify/cors";
import Fastify from "fastify";
import { API } from "./config/constants.js";
import { env } from "./config/env.js";
import { pool } from "./core/db.js";
import { AppError } from "./core/errors.js";
import { redis } from "./core/redis.js";
import { migrate } from "./db/migrate.js";
import { seed } from "./db/seed.js";
import { assistantRoutes } from "./modules/assistant/routes.js";
import { astrologyRoutes } from "./modules/astrology/routes.js";
import { bookingRoutes } from "./modules/bookings/routes.js";
import { catalogRoutes } from "./modules/catalog/routes.js";
import { darshanRoutes } from "./modules/darshan/routes.js";
import { feedRoutes } from "./modules/feed/routes.js";
import { notificationRoutes } from "./modules/notifications/routes.js";
import { panditRoutes } from "./modules/pandits/routes.js";
import { panjiRoutes } from "./modules/panji/routes.js";
import { profileRoutes } from "./modules/profile/routes.js";
import { sevaRoutes } from "./modules/sevas/routes.js";
import { socialRoutes } from "./modules/social/routes.js";
import { staffRoutes } from "./modules/staff/routes.js";
import { templeRoutes } from "./modules/temples/routes.js";
import { llm } from "./providers/llm/index.js";
import { payments } from "./providers/payments/index.js";

const app = Fastify({ logger: { level: env.NODE_ENV === "production" ? "info" : "warn" }, bodyLimit: API.bodyLimit });

await app.register(cors, { origin: true, methods: [...API.corsMethods] });

app.setErrorHandler((error, _request, reply) => {
  if (error instanceof AppError) return reply.code(error.status).send({ error: { code: error.code, message: error.message } });
  app.log.error(error);
  return reply.code(500).send({ error: { code: "INTERNAL", message: "Something went wrong." } });
});

/** Liveness plus the state of each dependency, for the container health check and for people. */
app.get("/health", async (_request, reply) => {
  const checks = await Promise.allSettled([pool.query("select 1"), redis.ping()]);
  const ok = checks.every((c) => c.status === "fulfilled");
  return reply.code(ok ? 200 : 503).send({
    ok,
    database: checks[0].status === "fulfilled",
    redis: checks[1].status === "fulfilled",
    payments: payments.name,
    assistant: env.ASSISTANT_ENABLED ? `${llm.name}:${env.LLM_MODEL}` : "off",
  });
});

// Each module is a self-contained plugin under the versioned prefix.
for (const routes of [catalogRoutes, panjiRoutes, darshanRoutes, sevaRoutes, bookingRoutes, assistantRoutes, staffRoutes, astrologyRoutes, notificationRoutes, feedRoutes, profileRoutes, templeRoutes, panditRoutes, socialRoutes]) {
  await app.register(routes, { prefix: API.prefix });
}

// In development the API owns the schema: migrate, then top up sample data.
await migrate((m) => console.log(`[db] ${m}`));
if (env.SEED_SAMPLE_DATA) await seed((m) => console.log(`[db] ${m}`));

await app.listen({ host: "0.0.0.0", port: env.API_PORT });
console.log(`[api] listening on ${env.API_PORT} | payments=${payments.name} | assistant=${env.ASSISTANT_ENABLED ? llm.name : "off"}`);
