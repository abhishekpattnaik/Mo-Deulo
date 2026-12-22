import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { assertAdmin, assertTempleRole, requireStaff } from "../../core/auth.js";
import { badRequest } from "../../core/errors.js";
import { bookingTemple, decideStream, markRefunded, reconciliation, streams, transition, worklist, type StaffAction } from "./service.js";

const WorklistQuery = z.object({ temple_id: z.string().min(1), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
const ActionBody = z.object({ action: z.enum(["accept", "assign", "unassign", "complete", "miss"]), pandit_id: z.string().optional() });
const DecisionBody = z.object({ status: z.enum(["approved", "rejected"]) });
const TRUST_ROLES = ["admin", "trust"] as const;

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
