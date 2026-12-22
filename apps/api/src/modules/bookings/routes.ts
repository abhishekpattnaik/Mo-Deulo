import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { requireUser } from "../../core/auth.js";
import { AppError, badRequest } from "../../core/errors.js";
import { payments } from "../../providers/payments/index.js";
import { getMine, listMine, pay, reserve, settle } from "./service.js";

const ReserveBody = z.object({
  seva_id: z.string().min(1),
  slot_id: z.string().uuid().optional(),
  muhurat_id: z.string().min(1).optional(),
  devotee_name: z.string().trim().min(1).max(120),
  gotra: z.string().trim().max(80).optional(),
  address: z.string().trim().max(400).optional(),
  family_member_id: z.string().uuid().optional(),
});

export async function bookingRoutes(app: FastifyInstance) {
  app.post("/bookings/reserve", { preHandler: requireUser }, async (request, reply) => {
    const body = ReserveBody.safeParse(request.body);
    if (!body.success) throw badRequest("Please check the booking details.");
    const b = body.data;
    const result = await reserve(request.userId!, {
      sevaId: b.seva_id, slotId: b.slot_id, muhuratId: b.muhurat_id, devoteeName: b.devotee_name,
      gotra: b.gotra, address: b.address, familyMemberId: b.family_member_id,
    });
    return reply.code(201).send(result);
  });

  app.post<{ Params: { id: string } }>("/bookings/:id/pay", { preHandler: requireUser }, (request) =>
    pay(request.userId!, request.params.id, request.body));

  app.get("/bookings", { preHandler: requireUser }, (request) => listMine(request.userId!));

  app.get<{ Params: { id: string } }>("/bookings/:id", { preHandler: requireUser }, (request) =>
    getMine(request.userId!, request.params.id));

  /**
   * Gateway webhook. Verified by the payment provider and idempotent: a
   * repeated delivery returns 200 and changes nothing. With the mock provider
   * there are no webhooks, so this answers 404.
   */
  app.post("/webhooks/payments", { config: { rawBody: true } }, async (request) => {
    const event = await payments.verifyWebhook({
      headers: request.headers as Record<string, unknown>,
      rawBody: typeof request.body === "string" ? request.body : JSON.stringify(request.body ?? {}),
    });
    if (!event) throw new AppError(404, "NO_WEBHOOK", "No payment webhook is configured for this provider.");
    await settle(event.orderId, event.result);
    return { ok: true };
  });
}
