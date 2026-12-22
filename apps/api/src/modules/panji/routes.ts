import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { SAMPLE } from "../../config/constants.js";
import { query } from "../../core/db.js";
import { badRequest } from "../../core/errors.js";

const Query = z.object({
  city_id: z.string().min(1),
  days: z.coerce.number().int().min(1).max(SAMPLE.panjiDaysAhead).default(SAMPLE.panjiDaysAhead),
});

/** Row shape returned to clients: matches PanjiEntrySchema in shared-types. */
export const PANJI_COLUMNS = `
  to_char(date, 'YYYY-MM-DD') as date, city_id, tithi, paksha, nakshatra, yoga,
  lucky_colour, sunrise, sunset, festivals, source_id,
  case when is_mock then jsonb_build_object('is_mock', true) end as mock`;

export async function panjiRoutes(app: FastifyInstance) {
  /** GET /v1/panji?city_id=…&days=30 : entries from today (India time) onwards. */
  app.get("/panji", async (request) => {
    const parsed = Query.safeParse(request.query);
    if (!parsed.success) throw badRequest("city_id is required.");
    const { city_id, days } = parsed.data;
    const { rows } = await query(
      `select ${PANJI_COLUMNS} from panji_entries
       where city_id = $1 and date >= (now() at time zone 'Asia/Kolkata')::date
       order by date limit $2`,
      [city_id, days],
    );
    return rows;
  });
}
