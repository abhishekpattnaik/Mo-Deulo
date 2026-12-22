/**
 * The day's guidance and the guide's chat. Both are calculated on the server:
 * there is no bundled sample for them, so they need the backend.
 *
 * Nothing here is saved. The chat lives in memory for the session only, and
 * birth details are sent with a question for that answer alone.
 */
import { DayGuideSchema, type DayGuide, type Locale } from "@modeula/shared-types";
import { API, ASTRO, ENDPOINTS } from "@/config";
import { isRashiKey } from "@/core/catalog";
import { birthDetails, type BirthRequest } from "@/core/contracts";
import { ApiError, apiPost, createStore, useStore } from "@/core/data";
import { isoDate } from "@/core/format";
import i18n from "@/core/i18n";

interface Natal { rashi: string; nakshatra_index: number }

let natalFor: string | null = null;
let natal: Promise<Natal | null> = Promise.resolve(null);

/** The rashi and nakshatra worked out from the birth details in the profile, if there are any. Asked for once per set of details. */
function natalFromBirth(request: BirthRequest | undefined): Promise<Natal | null> {
  if (!request) return Promise.resolve(null);
  const key = JSON.stringify(request);
  if (key !== natalFor) {
    natalFor = key;
    natal = apiPost<Natal>(ENDPOINTS.chart, request).catch(() => null);
  }
  return natal;
}

/** Today's guidance for a city. Personal when a rashi is chosen or birth details are in the profile. */
export async function fetchDayGuide(cityId: string, rashi: string | null): Promise<DayGuide> {
  const born = await natalFromBirth(birthDetails.get().request);
  const own = born ? { rashi: born.rashi, nakshatra_index: born.nakshatra_index } : isRashiKey(rashi) ? { rashi } : {};
  return DayGuideSchema.parse(await apiPost<unknown>(ENDPOINTS.dayGuide, { city_id: cityId, date: isoDate(new Date()), ...own }));
}

export interface ChatMessage {
  id: number;
  from: "me" | "guide";
  text: string;
  /** Set on a guide message that is a notice (could not answer), not an answer. */
  notice?: boolean;
  /** Set when the guide answered in a language other than the one in use. */
  inEnglish?: boolean;
}

const chat = createStore<ChatMessage[]>([]);
const busy = createStore(false);
export const useChat = () => useStore(chat);
export const useChatBusy = () => useStore(busy);

let nextId = 1;
const add = (message: Omit<ChatMessage, "id">) => chat.set([...chat.get(), { ...message, id: nextId++ }].slice(-ASTRO.chatHistory));

type AskResponse = { ok: true; answer: string; locale: Locale } | { ok: false; reason: "out_of_scope" | "ungrounded" };

/** Sends a question to the guide and adds its answer to the chat. `t` supplies the fixed notices. */
export async function askGuide(question: string, cityId: string, rashi: string | null, notices: { outOfScope: string; unsure: string; unavailable: string }) {
  const text = question.trim().slice(0, ASTRO.maxQuestionLength);
  if (!text || busy.get()) return;
  add({ from: "me", text });
  busy.set(true);
  try {
    const birth = birthDetails.get().request;
    const reply = await apiPost<AskResponse>(
      ENDPOINTS.astroAsk,
      { question: text, locale: i18n.language, city_id: cityId, date: isoDate(new Date()), ...(isRashiKey(rashi) ? { rashi } : {}), ...(birth ? { birth } : {}) },
      { timeoutMs: API.assistantTimeoutMs },
    );
    if (reply.ok) add({ from: "guide", text: reply.answer, inEnglish: reply.locale !== i18n.language });
    else add({ from: "guide", notice: true, text: reply.reason === "out_of_scope" ? notices.outOfScope : notices.unsure });
  } catch (error) {
    add({ from: "guide", notice: true, text: error instanceof ApiError && error.status === 400 ? notices.unsure : notices.unavailable });
  } finally {
    busy.set(false);
  }
}
