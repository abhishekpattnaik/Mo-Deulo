import type { FastifyInstance } from "fastify";
import { jwtVerify } from "jose";
import { z } from "zod";
import { ASSISTANT, DEFAULT_LOCALE, LOCALES } from "../../config/constants.js";
import { env } from "../../config/env.js";
import { AppError, badRequest } from "../../core/errors.js";
import { speechToText, textToSpeech } from "../../providers/speech/index.js";
import { answer } from "./service.js";

const Body = z.object({
  question: z.string().trim().min(1).max(ASSISTANT.maxQuestionLength),
  locale: z.enum(LOCALES).optional(),
  city_id: z.string().optional(),
});

const VoiceBody = z.object({
  audio_base64: z.string().min(1),
  content_type: z.string().min(1),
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

  /** GET /v1/assistant/capabilities : what the assistant can do right now, so the app only offers what works. */
  app.get("/assistant/capabilities", async () => ({
    chat: env.ASSISTANT_ENABLED,
    voice: { speech_to_text: speechToText.available, text_to_speech: textToSpeech.available },
  }));

  /**
   * POST /v1/assistant/voice : a spoken question in, the grounded answer out
   * as text and, when speech out is available, as audio. It wraps the same
   * `answer` function as the chat. With no speech service configured it
   * answers 503 with a plain message, and the app falls back to typing.
   */
  app.post("/assistant/voice", { bodyLimit: ASSISTANT.voiceBodyLimit }, async (request) => {
    if (!env.ASSISTANT_ENABLED) throw new AppError(404, "ASSISTANT_DISABLED", "The assistant is switched off.");
    if (!speechToText.available) throw new AppError(503, "VOICE_UNAVAILABLE", "Voice is not switched on. Please type your question, or use your keyboard's microphone.");
    const body = VoiceBody.safeParse(request.body);
    if (!body.success) throw badRequest("Please send a recording.");
    const locale = body.data.locale ?? DEFAULT_LOCALE;
    const question = await speechToText.transcribe({ audio: Buffer.from(body.data.audio_base64, "base64"), contentType: body.data.content_type, locale });
    const reply = await answer({ question, locale, cityId: body.data.city_id, userId: await optionalUserId(request.headers.authorization) });
    const spoken = textToSpeech.available ? await textToSpeech.synthesize({ text: reply.text, locale }) : null;
    return { question, ...reply, audio: spoken ? { content_type: spoken.contentType, data_base64: spoken.audio.toString("base64") } : null };
  });
}
