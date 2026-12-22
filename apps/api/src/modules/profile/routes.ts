import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { MY_DATA } from "../../config/constants.js";
import { requireUser } from "../../core/auth.js";
import { AppError, badRequest } from "../../core/errors.js";
import { addRoutineDays, eraseProfile, getBookmarks, getProfile, getRoutine, saveBookmarks, saveProfile } from "./service.js";

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => !Number.isNaN(Date.parse(d)));
const Name = z.string().trim().min(1).max(MY_DATA.nameMaxLength);
const ProfileBody = z.object({
  /** Must be true: the devotee's agreement to store these details. */
  consent: z.literal(true),
  dob: Day.optional(),
  birth_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  birth_place: z.string().trim().min(1).max(MY_DATA.nameMaxLength).optional(),
  family: z.array(z.object({
    id: z.string().min(1).max(MY_DATA.nameMaxLength), name: Name, gotra: Name.optional(), rashi: Name.optional(), birthday: Day.optional(),
  })).max(MY_DATA.maxFamilyMembers),
});

/** The devotee's own data. Every route requires sign-in and reads or writes only the caller's rows. */
export async function profileRoutes(app: FastifyInstance) {
  app.addHook("preHandler", requireUser);

  app.get("/me/profile", async (request) => ({ profile: await getProfile(request.userId!) }));

  /** Stores birth details and the family vault. Refused without the devotee's explicit consent. */
  app.put("/me/profile", async (request) => {
    const body = ProfileBody.safeParse(request.body);
    if (!body.success) {
      const noConsent = (request.body as { consent?: unknown } | null)?.consent !== true;
      if (noConsent) throw new AppError(403, "CONSENT_REQUIRED", "These details are stored only with your consent.");
      throw badRequest("Please check the profile details.");
    }
    const { consent: _consent, ...profile } = body.data;
    return { profile: await saveProfile(request.userId!, profile) };
  });

  /** Withdraws consent: the stored profile and family vault are erased. */
  app.delete("/me/profile", (request) => eraseProfile(request.userId!));

  app.get("/me/routine", (request) => getRoutine(request.userId!));
  app.put("/me/routine", async (request) => {
    const body = z.object({ days: z.array(Day).max(MY_DATA.maxRoutineDays) }).safeParse(request.body);
    if (!body.success) throw badRequest("days must be a list of dates (YYYY-MM-DD).");
    return addRoutineDays(request.userId!, body.data.days);
  });

  app.get("/me/bookmarks", (request) => getBookmarks(request.userId!));
  app.put("/me/bookmarks", async (request) => {
    const body = z.object({ bookmarks: z.array(z.string().min(1).max(MY_DATA.bookmarkMaxLength)).max(MY_DATA.maxBookmarks) }).safeParse(request.body);
    if (!body.success) throw badRequest("bookmarks must be a list of passage keys.");
    return saveBookmarks(request.userId!, [...new Set(body.data.bookmarks)]);
  });
}
