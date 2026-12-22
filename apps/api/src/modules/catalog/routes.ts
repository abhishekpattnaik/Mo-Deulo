import type { FastifyInstance } from "fastify";
import { query } from "../../core/db.js";
import { listTemples } from "../temples/service.js";

/** Cities and temples: reference data shared by every screen. */
export async function catalogRoutes(app: FastifyInstance) {
  app.get("/cities", async () => (await query("select id, name, state from cities order by id")).rows);

  /** Each temple with its page: description, cover and photos, as kept by its trust. */
  app.get("/temples", () => listTemples());
}
