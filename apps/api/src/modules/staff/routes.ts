import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { assertAdmin, assertTempleRole, requireStaff } from "../../core/auth.js";
import { ALERTS } from "../../config/constants.js";
import { badRequest } from "../../core/errors.js";
import { createRitual, deleteRitual, listRituals, ritualTemple, updateRitual } from "../notifications/rituals.js";
import { bookingTemple, decideStream, markRefunded, reconciliation, streams, transition, worklist, type StaffAction } from "./service.js";

const WorklistQuery = z.object({ temple_id: z.string().min(1), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
const ActionBody = z.object({ action: z.enum(["accept", "assign", "unassign", "complete", "miss"]), pandit_id: z.string().optional() });
const DecisionBody = z.object({ status: z.enum(["approved", "rejected"]) });
const TRUST_ROLES = ["admin", "trust"] as const;

const RitualName = z.string().trim().min(1).max(ALERTS.ritualTitleMaxLength);
const RitualBody = z.object({
  ritual_type: z.enum(["aarti", "live_chant"]),
  title: z.object({ en: RitualName, or: RitualName.optional(), hi: RitualName.optional() }),
  starts_at: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  days_of_week: z.array(z.number().int().min(0).max(6)).min(1).max(7),
});
const RITUAL_HELP = "A ritual needs a kind, an English name, a time (HH:MM) and at least one day.";

/** Portal endpoints. Every route requires a staff sign-in; each checks the caller's role for the temple concerned. */
export async function staffRoutes(app: FastifyInstance) {
  app.addHook("preHandler", requireStaff);

  /** Who is signed in, and which temples they may work on. */
  app.get("/staff/me", async (request) => ({ user_id: request.userId, memberships: request.memberships }));

  // ---- Temple trust (Tier 2) ----
  app.get("/staff/worklist", async (request) => {
    const q = WorklistQuery.safeParse(request.query);
    if (!q.success) throw badRequest("temple_id and date (YYYY-MM-DD) are required.");
    assertTempleRole(request, q.data.temple_id, [...TRUST_ROLES]);
    return worklist(q.data.temple_id, q.data.date);
  });

  app.post<{ Params: { id: string } }>("/staff/bookings/:id/fulfilment", async (request) => {
    const body = ActionBody.safeParse(request.body);
    if (!body.success) throw badRequest("A valid action is required.");
    assertTempleRole(request, await bookingTemple(request.params.id), [...TRUST_ROLES]);
    return transition(request.params.id, body.data.action as StaffAction, request.userId!, body.data.pandit_id);
  });

  /** The temple's ritual times, which the devotees' alerts are planned from. */
  app.get<{ Querystring: { temple_id?: string } }>("/staff/rituals", async (request) => {
    const templeId = request.query.temple_id;
    if (!templeId) throw badRequest("temple_id is required.");
    assertTempleRole(request, templeId, [...TRUST_ROLES]);
    return listRituals(templeId);
  });

  app.post("/staff/rituals", async (request, reply) => {
    const body = RitualBody.extend({ temple_id: z.string().min(1) }).safeParse(request.body);
    if (!body.success) throw badRequest(RITUAL_HELP);
    const { temple_id, ...ritual } = body.data;
    assertTempleRole(request, temple_id, [...TRUST_ROLES]);
    return reply.code(201).send(await createRitual(temple_id, ritual));
  });

  app.put<{ Params: { id: string } }>("/staff/rituals/:id", async (request) => {
    const body = RitualBody.safeParse(request.body);
    if (!body.success) throw badRequest(RITUAL_HELP);
    assertTempleRole(request, await ritualTemple(request.params.id), [...TRUST_ROLES]);
    return updateRitual(request.params.id, body.data);
  });

  app.delete<{ Params: { id: string } }>("/staff/rituals/:id", async (request) => {
    assertTempleRole(request, await ritualTemple(request.params.id), [...TRUST_ROLES]);
    return deleteRitual(request.params.id);
  });

  // ---- Platform admin (Tier 1) ----
  app.get("/staff/streams", async (request) => { assertAdmin(request); return streams(); });

  app.post<{ Params: { id: string } }>("/staff/streams/:id/decision", async (request) => {
    assertAdmin(request);
    const body = DecisionBody.safeParse(request.body);
    if (!body.success) throw badRequest("status must be approved or rejected.");
    return decideStream(request.params.id, body.data.status, request.userId!);
  });

  app.get("/staff/reconciliation", async (request) => { assertAdmin(request); return reconciliation(); });

  app.post<{ Params: { id: string } }>("/staff/bookings/:id/refunded", async (request) => {
    assertAdmin(request);
    return markRefunded(request.params.id, request.userId!);
  });
}
