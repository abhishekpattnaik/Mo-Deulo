import type { Locale } from "@modeula/shared-types";
import { API, ENDPOINTS } from "@/config";
import { ApiError, apiPost } from "@/core/data";

export type ChipKey = "panji" | "darshan" | "book" | "bookings";
const CHIP_KEYS: readonly string[] = ["panji", "darshan", "book", "bookings"];

export interface AssistantAnswer {
  /** Text to show, or a translation key when `isKey` is set (sample answers and fixed fallbacks). */
  text: string;
  isKey?: boolean;
  chips: ChipKey[];
}

/** Sample build: a few fixed replies chosen by keyword, so the screen can be tried without a server. */
const SAMPLE_RULES: { words: string[]; key: string; chips: ChipKey[] }[] = [
  { words: ["tithi", "panji", "nakshatra", "sunrise", "ତିଥି", "ପଞ୍ଜିକା", "तिथि", "पंजी"], key: "assistant.sample.panji", chips: ["panji"] },
  { words: ["darshan", "live", "aarti", "ଦର୍ଶନ", "ଆରତି", "दर्शन", "आरती"], key: "assistant.sample.darshan", chips: ["darshan"] },
  { words: ["seva", "price", "cost", "puja", "ସେବା", "ମୂଲ୍ୟ", "सेवा", "मूल्य"], key: "assistant.sample.seva", chips: ["book"] },
  { words: ["booking", "ବୁକିଂ", "बुकिंग"], key: "assistant.sample.bookings", chips: ["bookings"] },
];

function sampleAnswer(question: string): AssistantAnswer {
  const q = question.toLowerCase();
  const rule = SAMPLE_RULES.find((r) => r.words.some((w) => q.includes(w)));
  return rule ? { text: rule.key, isKey: true, chips: rule.chips } : { text: "assistant.sample.other", isKey: true, chips: ["panji", "darshan", "book"] };
}

/**
 * Asks the assistant. With a server, the answer comes from the API, which
 * builds it only from database rows. Without one, a fixed sample reply.
 * Never throws: an unreachable assistant returns the "not available" text.
 */
export async function ask(question: string, locale: Locale, cityId: string): Promise<AssistantAnswer> {
  if (!API.enabled) return sampleAnswer(question);
  try {
    const reply = await apiPost<{ text: string; action_chips?: string[] }>(
      ENDPOINTS.assistantChat,
      { question, locale, city_id: cityId },
      { auth: true, timeoutMs: API.assistantTimeoutMs },
    );
    return { text: reply.text, chips: (reply.action_chips ?? []).filter((c): c is ChipKey => CHIP_KEYS.includes(c)) };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { text: "assistant.unavailable", isKey: true, chips: [] };
  }
}
