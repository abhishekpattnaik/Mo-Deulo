import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { ASTROLOGY, LOCALES } from "../../config/constants.js";
import { env } from "../../config/env.js";
import { query } from "../../core/db.js";
import { AppError, badRequest, notFound } from "../../core/errors.js";
import { LlmUnavailableError } from "../../providers/llm/index.js";
import { ask } from "./ask.js";
import { dashaFor, transits } from "./dasha.js";
import { dayGuide } from "./dayGuide.js";
import { chartFor } from "./engine.js";
import { RASHI_KEYS } from "./names.js";

const Body = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  utc_offset_minutes: z.number().int().min(-720).max(840),
});

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** The person's own rashi and nakshatra, when known. Optional: without them the guidance is for the day in general. */
const Natal = { rashi: z.enum(RASHI_KEYS).optional(), nakshatra_index: z.number().int().min(0).max(26).optional() };
const DayBody = z.object({ city_id: z.string().min(1), date: Day, ...Natal });
const AskBody = z.object({
  question: z.string().trim().min(1).max(ASTROLOGY.maxQuestionLength),
  locale: z.enum(LOCALES),
  city_id: z.string().min(1),
  date: Day,
  ...Natal,
  birth: Body.optional(),
});

async function cityOf(id: string) {
  const row = (await query<{ name: { en: string }; lat: number | null; lng: number | null }>("select name, lat, lng from cities where id = $1", [id])).rows[0];
  if (!row || row.lat === null || row.lng === null) throw notFound("That city");
  return { name: row.name.en, lat: row.lat, lng: row.lng };
}

export async function astrologyRoutes(app: FastifyInstance) {
  /**
   * POST /v1/astrology/chart : a birth chart for a date, time and place.
   * Stateless by design: the birth details are used for the calculation and
   * are neither stored nor logged (see the privacy gate in docs/02).
   */
  app.post("/astrology/chart", async (request) => {
    const body = Body.safeParse(request.body);
    if (!body.success) throw badRequest("A date (YYYY-MM-DD), time (HH:MM), latitude, longitude and UTC offset are required.");
    const { date, time, lat, lng, utc_offset_minutes } = body.data;
    const moment = new Date(Date.parse(`${date}T${time}:00Z`) - utc_offset_minutes * 60_000);
    if (Number.isNaN(moment.getTime())) throw badRequest("That date is not valid.");
    // The Dasha is counted from the same birth moment, so it travels with the chart.
    return { ...chartFor(moment, lat, lng), dasha: dashaFor(moment) };
  });

  /**
   * POST /v1/astrology/transits : where the grahas are now, counted from a
   * rashi and a lagna when they are sent. Stateless.
   */
  app.post("/astrology/transits", async (request) => {
    const body = z.object({ rashi: z.enum(RASHI_KEYS).optional(), lagna: z.enum(RASHI_KEYS).optional() }).safeParse(request.body ?? {});
    if (!body.success) throw badRequest("rashi and lagna, when sent, must be rashi keys.");
    return transits(new Date(), body.data);
  });

  /**
   * POST /v1/astrology/day : the day's guidance for a city: windows to use
   * and to avoid, Choghadiya, the favourable slots by purpose and, when a
   * rashi or nakshatra is sent, Chandra bala and Tara bala. Stateless.
   */
  app.post("/astrology/day", async (request) => {
    const body = DayBody.safeParse(request.body);
    if (!body.success) throw badRequest("A city and a date (YYYY-MM-DD) are required.");
    const city = await cityOf(body.data.city_id);
    return dayGuide(body.data.date, city.lat, city.lng, ASTROLOGY.utcOffsetMinutes, body.data);
  });

  /**
   * POST /v1/astrology/ask : a question answered by the language model from
   * calculated facts only (see ask.ts). Birth details, when sent, are used
   * for this answer and are neither stored nor logged.
   */
  app.post("/astrology/ask", async (request) => {
    if (!env.ASSISTANT_ENABLED) throw new AppError(503, "GUIDE_OFF", "The guide is switched off.");
    const body = AskBody.safeParse(request.body);
    if (!body.success) throw badRequest("A question, a language, a city and a date are required.");
    const { city_id, date, ...rest } = body.data;
    try {
      return await ask({ ...rest, day: date, city: await cityOf(city_id) });
    } catch (error) {
      if (error instanceof LlmUnavailableError) throw new AppError(503, "GUIDE_UNAVAILABLE", "The guide is not available right now.");
      throw error;
    }
  });
}
