import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { ALERTS, LOCALES } from "../../config/constants.js";
import { requireUser } from "../../core/auth.js";
import { badRequest } from "../../core/errors.js";
import { getPrefs, savePrefs, upcoming } from "./service.js";

const ClockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

const PrefsBody = z.object({
  enabled: z.boolean(),
  lead_minutes: z.number().int().refine((n) => ALERTS.leadMinuteOptions.includes(n)),
  quiet_start: ClockTime.nullable(),
  quiet_end: ClockTime.nullable(),
  temple_ids: z.array(z.string().min(1)).max(ALERTS.maxTemples),
  locale: z.enum(LOCALES),
  utc_offset_minutes: z.number().int().min(-720).max(840),
  /** The device's push token, once real push is connected. */
  push_token: z.string().min(1).max(4096).optional(),
}).refine((b) => (b.quiet_start === null) === (b.quiet_end === null));

export async function notificationRoutes(app: FastifyInstance) {
  app.get("/notifications/prefs", { preHandler: requireUser }, async (request) => ({ prefs: await getPrefs(request.userId!) }));

  /** Saves the devotee's alert choices and returns the alerts now planned for them. */
  app.put("/notifications/prefs", { preHandler: requireUser }, async (request) => {
    const body = PrefsBody.safeParse(request.body);
    if (!body.success) throw badRequest("Please check the alert settings.");
    return savePrefs(request.userId!, body.data);
  });

  app.get("/notifications/upcoming", { preHandler: requireUser }, async (request) => ({ upcoming: await upcoming(request.userId!) }));
}
