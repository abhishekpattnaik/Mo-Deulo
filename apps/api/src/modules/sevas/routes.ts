import type { FastifyInstance } from "fastify";
import { query } from "../../core/db.js";
import { affiliations } from "../pandits/service.js";

export async function sevaRoutes(app: FastifyInstance) {
  /** GET /v1/sevas : every active seva (small catalogue; clients filter by temple). */
  app.get("/sevas", async () =>
    (await query("select id, temple_id, kind, name, description, price_paise from seva_offerings where active order by temple_id, price_paise desc")).rows);

  /** GET /v1/sevas/:id/slots : future slots with remaining capacity. */
  app.get<{ Params: { id: string } }>("/sevas/:id/slots", async (request) =>
    (await query(
      `select id, seva_id, starts_at, capacity, (capacity - booked) as remaining
       from seva_slots where seva_id = $1 and starts_at > now() order by starts_at`,
      [request.params.id],
    )).rows);

  app.get("/muhurats", async () =>
    (await query("select id, starts_at, ends_at, is_mock from muhurats where starts_at > now() order by starts_at")).rows);

  /** The approved pandits, each with the temple that lists them: what the booking screens show. */
  app.get("/pandits", () => affiliations());

  /** GET /v1/life-needs : the five needs, each with the sevas mapped to it. */
  app.get("/life-needs", async () =>
    (await query(
      `select n.key, n.title, coalesce(array_agg(s.seva_id) filter (where s.seva_id is not null), '{}') as seva_ids
       from life_needs n left join life_need_sevas s on s.need_key = n.key
       group by n.key, n.title, n.sort_order order by n.sort_order`,
    )).rows);
}
