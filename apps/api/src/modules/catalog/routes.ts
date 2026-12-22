import type { FastifyInstance } from "fastify";
import { query } from "../../core/db.js";

/** Cities and temples: reference data shared by every screen. */
export async function catalogRoutes(app: FastifyInstance) {
  app.get("/cities", async () => (await query("select id, name, state from cities order by id")).rows);

  app.get("/temples", async () =>
    (await query("select id, city_id, name, deity, tagline, image_key, lat, lng, is_flagship from temples order by id")).rows);
}
