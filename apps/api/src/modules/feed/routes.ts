import type { FastifyInstance } from "fastify";
import { feedFor } from "./service.js";

export async function feedRoutes(app: FastifyInstance) {
  /** GET /v1/feed?city_id= : the live posts a devotee in that city sees. Public, like the rest of the catalogue. */
  app.get<{ Querystring: { city_id?: string } }>("/feed", (request) => feedFor(request.query.city_id || undefined));
}
