import type { FastifyInstance } from "fastify";
import { jwtVerify } from "jose";
import { z } from "zod";
import { ASSISTANT, LOCALES } from "../../config/constants.js";
import { env } from "../../config/env.js";
import { AppError, badRequest } from "../../core/errors.js";
import { answer } from "./service.js";

const Body = z.object({
  question: z.string().trim().min(1).max(ASSISTANT.maxQuestionLength),
  locale: z.enum(LOCALES).optional(),
  city_id: z.string().optional(),
});

const secret = new TextEncoder().encode(env.JWT_SECRET);

/** Sign-in is optional here: without it, questions about "my bookings" are declined. */
async function optionalUserId(header?: string): Promise<string | undefined> {
  if (!header?.startsWith("Bearer ")) return undefined;
  try {
    const { payload } = await jwtVerify(header.slice(7), secret, { algorithms: ["HS256"], audience: "authenticated" });
    return typeof payload.sub === "string" ? payload.sub : undefined;
  } catch {
    return undefined;
  }
}

export async function assistantRoutes(app: FastifyInstance) {
  /** POST /v1/assistant/chat : text question in, grounded answer out. */
  app.post("/assistant/chat", async (request) => {
    if (!env.ASSISTANT_ENABLED) throw new AppError(404, "ASSISTANT_DISABLED", "The assistant is switched off.");
    const body = Body.safeParse(request.body);
    if (!body.success) throw badRequest("Please send a question.");
    return answer({
      question: body.data.question,
      locale: body.data.locale,
      cityId: body.data.city_id,
      userId: await optionalUserId(request.headers.authorization),
    });
  });

  /**
   * PLACEHOLDER: voice (roadmap Phase 6). Speech-to-text and text-to-speech
   * sit behind their own adapters (STT_PROVIDER, TTS_PROVIDER), separate from
   * the reasoning model, and wrap the same `answer` function.
   */
  app.post("/assistant/voice", async () => {
    throw new AppError(501, "VOICE_NOT_IMPLEMENTED", "Voice is not implemented yet. Use /assistant/chat.");
  });
}
