import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { badRequest } from "../../core/errors.js";
import { chartFor } from "./engine.js";

const Body = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  utc_offset_minutes: z.number().int().min(-720).max(840),
});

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
    return chartFor(moment, lat, lng);
  });
}
