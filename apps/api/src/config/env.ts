/**
 * The ONE place the API reads its environment. Every URL, port, secret and
 * model name comes through here, validated at start-up. A missing or invalid
 * key stops the process with a message naming it.
 */
import { z } from "zod";

const bool = z.enum(["true", "false"]).transform((v) => v === "true");
const optional = z.string().optional().transform((v) => (v ? v : undefined));

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().positive(),

  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  SUPABASE_AUTH_URL: z.string().url(),
  SUPABASE_STORAGE_URL: z.string().url(),
  /** The storage address a phone on the same network can reach: links to files are built from it. */
  SUPABASE_STORAGE_PUBLIC_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

  PAYMENT_PROVIDER: z.enum(["mock", "razorpay"]),
  RAZORPAY_KEY_ID: optional,
  RAZORPAY_KEY_SECRET: optional,
  RAZORPAY_WEBHOOK_SECRET: optional,
  BOOKING_HOLD_MINUTES: z.coerce.number().int().positive(),

  ASSISTANT_ENABLED: bool,
  LLM_PROVIDER: z.enum(["ollama", "openai_compatible"]),
  LLM_BASE_URL: z.string().url(),
  LLM_MODEL: z.string().min(1),
  LLM_API_KEY: optional,
  LLM_TIMEOUT_MS: z.coerce.number().int().positive(),
  LLM_MAX_OUTPUT_TOKENS: z.coerce.number().int().positive(),
  LLM_TEMPERATURE: z.coerce.number().min(0).max(2),
  /** Languages the configured model writes well enough to answer in. Others are answered in English. */
  LLM_ANSWER_LOCALES: z.string().default("en").transform((v) => v.split(",").map((x) => x.trim()).filter(Boolean)),

  STT_PROVIDER: z.enum(["none", "sarvam"]),
  TTS_PROVIDER: z.enum(["none", "sarvam"]),

  YOUTUBE_PROVIDER: z.enum(["mock", "youtube"]),
  YOUTUBE_API_KEY: optional,
  YOUTUBE_POLL_SECONDS: z.coerce.number().int().positive(),

  PUSH_PROVIDER: z.enum(["log", "fcm"]),
  FCM_SERVICE_ACCOUNT_JSON: optional,

  SEED_SAMPLE_DATA: bool,
  /** Password for the sample portal staff accounts created with the sample data. Development only. */
  DEV_STAFF_PASSWORD: optional,
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const problems = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
  console.error(`Invalid environment. Check the .env file at the repository root:\n${problems}`);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
