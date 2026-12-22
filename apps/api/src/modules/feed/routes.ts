import type { FastifyInstance } from "fastify";
import { optionalUserId } from "../../core/auth.js";
import { feedFor } from "./service.js";

export async function feedRoutes(app: FastifyInstance) {
  /** GET /v1/feed : the platform's live posts, plus those of the temples the signed-in devotee follows. */
  app.get("/feed", async (request) => feedFor(await optionalUserId(request)));
}
