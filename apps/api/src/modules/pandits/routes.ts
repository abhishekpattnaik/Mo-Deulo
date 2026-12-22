import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { LOCALES, PANDIT } from "../../config/constants.js";
import { requireUser } from "../../core/auth.js";
import { badRequest } from "../../core/errors.js";
import { myPandit, requestTemple, saveMyPandit, withdrawRequest } from "./service.js";

const text = (max: number) => z.string().trim().min(1).max(max);
const localized = (max: number) => z.object({ en: text(max), or: text(max).optional(), hi: text(max).optional() });
const ProfileBody = z.object({
  name: localized(PANDIT.nameMaxLength),
  speciality: localized(PANDIT.nameMaxLength),
  years_experience: z.number().int().min(0).max(PANDIT.maxYears),
  languages: z.array(z.enum(LOCALES)).min(1),
  bio: localized(PANDIT.bioMaxLength).optional(),
});

/** A pandit's own profile and their requests to temples. Every route requires sign-in and touches only the caller's profile. */
export async function panditRoutes(app: FastifyInstance) {
  app.addHook("preHandler", requireUser);

  app.get("/me/pandit", (request) => myPandit(request.userId!));

  app.put("/me/pandit", async (request) => {
    const body = ProfileBody.safeParse(request.body);
    if (!body.success) throw badRequest("A pandit profile needs a name, a speciality, years of experience and at least one language.");
    return saveMyPandit(request.userId!, body.data);
  });

  /** Asks a temple to list the pandit. Its trust approves or rejects in the portal. */
  app.post("/me/pandit/requests", async (request, reply) => {
    const body = z.object({ temple_id: z.string().min(1), message: text(PANDIT.messageMaxLength).optional() }).safeParse(request.body);
    if (!body.success) throw badRequest("A temple is required.");
    return reply.code(201).send(await requestTemple(request.userId!, body.data.temple_id, body.data.message));
  });

  app.delete<{ Params: { id: string } }>("/me/pandit/requests/:id", (request) => withdrawRequest(request.userId!, request.params.id));
}
