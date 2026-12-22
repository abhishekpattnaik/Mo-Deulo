/**
 * The assistant's five steps (docs/01 sections 8 and 14.3):
 *   1. understand  the model classifies the question (it writes no facts)
 *   2. look up     typed PostgreSQL queries fetch the facts
 *   3. compose     the server words the answer from fixed templates
 *   4. render      dates, times, prices and statuses are inserted from the rows
 *   5. verify      guaranteed by construction: every value in the answer came
 *                  from a row, because the model never writes answer text
 *
 * The model is used ONLY for step 1. A weak or wrong model can therefore pick
 * the wrong topic, but it can never invent a date or a price.
 */
import { z } from "zod";
import { ASSISTANT, DEFAULT_LOCALE, type Locale } from "../../config/constants.js";
import { asUser, query } from "../../core/db.js";
import { llm, LlmUnavailableError } from "../../providers/llm/index.js";
import { TEXT, type Citation } from "./text.js";

type Localized = Partial<Record<Locale, string>> & { en: string };
const pick = (text: Localized, locale: Locale) => text[locale] ?? text.en;

const Understanding = z.object({
  intent: z.enum(["panji", "darshan", "seva_prices", "my_bookings", "other"]),
  temple_id: z.string().nullable().optional(),
  day: z.enum(["today", "tomorrow"]).nullable().optional(),
});
type Understanding = z.infer<typeof Understanding>;

export interface AssistantReply {
  text: string;
  /** False when the assistant had no grounded answer and returned the fixed fallback. */
  grounded: boolean;
  /** True when the model server could not be reached. */
  unavailable?: boolean;
  citations: Citation[];
  /** Route keys the app maps to its own routes. */
  action_chips: string[];
}

async function understand(question: string, temples: { id: string; name: Localized }[]): Promise<Understanding | null> {
  const system = [
    "You route questions for a Hindu temple app. Reply with ONE JSON object and nothing else.",
    'Schema: {"intent": "panji" | "darshan" | "seva_prices" | "my_bookings" | "other", "temple_id": string | null, "day": "today" | "tomorrow" | null}',
    "intent meanings: panji = tithi, nakshatra, sunrise, sunset, festival or lucky colour for a day; darshan = live video, aarti timing or stream status;",
    "seva_prices = what sevas or pujas cost or which are offered; my_bookings = the user's own bookings; other = anything else.",
    `temple_id must be one of: ${temples.map((t) => `"${t.id}" (${t.name.en})`).join(", ")}, or null if no temple is named.`,
    "The question may be in Odia, Hindi or English. Never answer the question itself.",
  ].join("\n");
  const raw = await llm.complete({ json: true, messages: [{ role: "system", content: system }, { role: "user", content: question }] });
  try {
    const parsed = Understanding.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const fallback = (locale: Locale, unavailable = false): AssistantReply => ({
  text: unavailable ? TEXT[locale].unavailable : TEXT[locale].noAnswer,
  grounded: false,
  ...(unavailable ? { unavailable: true } : {}),
  citations: [],
  action_chips: ["panji", "darshan", "book"],
});

export async function answer(input: { question: string; locale?: Locale; cityId?: string; userId?: string }): Promise<AssistantReply> {
  const locale = input.locale ?? DEFAULT_LOCALE;
  const t = TEXT[locale];
  const temples = (await query<{ id: string; city_id: string; name: Localized }>("select id, city_id, name from temples order by id")).rows;

  let u: Understanding | null;
  try {
    u = await understand(input.question.slice(0, ASSISTANT.maxQuestionLength), temples);
  } catch (error) {
    if (error instanceof LlmUnavailableError) return fallback(locale, true);
    throw error;
  }
  if (!u || u.intent === "other") return fallback(locale);

  // Which temple: the one named, else the devotee's city, else none.
  const temple = temples.find((x) => x.id === u.temple_id) ?? temples.find((x) => x.city_id === input.cityId);

  if (u.intent === "panji") {
    const cityId = temple?.city_id ?? input.cityId ?? temples[0]?.city_id;
    const offset = u.day === "tomorrow" ? 1 : 0;
    const row = (await query<{
      date: string; tithi: Localized; paksha: Localized; nakshatra: Localized; sunrise: string; sunset: string;
      festivals: { name: Localized }[]; is_mock: boolean;
    }>(
      `select to_char(date, 'YYYY-MM-DD') as date, tithi, paksha, nakshatra, sunrise, sunset, festivals, is_mock
       from panji_entries where city_id = $1 and date = (now() at time zone 'Asia/Kolkata')::date + $2::int`,
      [cityId, offset])).rows[0];
    if (!row) return fallback(locale);
    const festivals = row.festivals.map((f) => pick(f.name, locale));
    return {
      text: t.panji({
        date: row.date, tithi: pick(row.tithi, locale), paksha: pick(row.paksha, locale), nakshatra: pick(row.nakshatra, locale),
        sunrise: row.sunrise, sunset: row.sunset, festivals, sample: row.is_mock,
      }),
      grounded: true,
      citations: [{ table: "panji_entries", id: `${cityId}/${row.date}` }],
      action_chips: ["panji"],
    };
  }

  if (u.intent === "darshan") {
    if (!temple) return { ...fallback(locale), text: t.whichTemple, action_chips: ["darshan"] };
    const rows = (await query<{ id: string; title: Localized; state: string; scheduled_at: Date | null }>(
      "select id, title, state, scheduled_at from darshan_schedules where temple_id = $1 order by (state = 'live') desc, scheduled_at nulls last limit $2",
      [temple.id, ASSISTANT.maxRows])).rows;
    if (rows.length === 0) return fallback(locale);
    return {
      text: t.darshan({
        temple: pick(temple.name, locale),
        items: rows.map((r) => ({ title: pick(r.title, locale), state: r.state, at: r.scheduled_at })),
      }),
      grounded: true,
      citations: rows.map((r) => ({ table: "darshan_schedules", id: r.id })),
      action_chips: ["darshan"],
    };
  }

  if (u.intent === "seva_prices") {
    if (!temple) return { ...fallback(locale), text: t.whichTemple, action_chips: ["book"] };
    const rows = (await query<{ id: string; name: Localized; price_paise: number }>(
      "select id, name, price_paise from seva_offerings where temple_id = $1 and active order by price_paise limit $2",
      [temple.id, ASSISTANT.maxRows])).rows;
    if (rows.length === 0) return fallback(locale);
    return {
      text: t.sevas({ temple: pick(temple.name, locale), items: rows.map((r) => ({ name: pick(r.name, locale), pricePaise: r.price_paise })) }),
      grounded: true,
      citations: rows.map((r) => ({ table: "seva_offerings", id: r.id })),
      action_chips: ["book"],
    };
  }

  // my_bookings: read as the user, under row-level security.
  if (!input.userId) return { ...fallback(locale), text: t.signInForBookings, action_chips: ["bookings"] };
  const rows = await asUser(input.userId, async (client) => (await client.query<{
    id: string; slot_at: Date; payment_status: string; fulfilment_status: string | null; seva_name: Localized;
  }>(
    `select b.id, b.slot_at, b.payment_status, b.fulfilment_status, s.name as seva_name
     from bookings b join seva_offerings s on s.id = b.seva_id order by b.slot_at desc limit $1`,
    [ASSISTANT.maxRows])).rows);
  if (rows.length === 0) return { text: t.noBookings, grounded: true, citations: [], action_chips: ["book"] };
  return {
    text: t.bookings({ items: rows.map((r) => ({ id: r.id, seva: pick(r.seva_name, locale), at: r.slot_at, payment: r.payment_status, ritual: r.fulfilment_status })) }),
    grounded: true,
    citations: rows.map((r) => ({ table: "bookings", id: r.id })),
    action_chips: ["bookings"],
  };
}
