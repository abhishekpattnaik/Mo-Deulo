/**
 * "Ask the guide": a question about the day or a birth chart, answered by the
 * language model from facts this server has calculated.
 *
 * Grounding rule: the model is given a sheet of facts (today's Panji, the
 * day's windows and favourable slots, and the chart when birth details are
 * sent) and may interpret them, but it may not introduce a clock time of its
 * own. Every time in its answer is checked against the sheet; an answer that
 * fails the check is not shown. Nothing is stored or logged.
 */
import { ASTROLOGY, DEFAULT_LOCALE, type Locale } from "../../config/constants.js";
import { env } from "../../config/env.js";
import { llm, type LlmProvider } from "../../providers/llm/index.js";
import { dayGuide, type DayGuide } from "./dayGuide.js";
import { chartFor, panjiForDay, type Chart } from "./engine.js";
import { RASHI_KEYS } from "./names.js";

export interface AskInput {
  question: string;
  locale: Locale;
  day: string;
  city: { name: string; lat: number; lng: number };
  rashi?: Chart["rashi"];
  nakshatra_index?: number;
  birth?: { date: string; time: string; lat: number; lng: number; utc_offset_minutes: number };
}

const LANGUAGE: Record<Locale, string> = { en: "English", hi: "Hindi (हिन्दी)", or: "Odia (ଓଡ଼ିଆ)" };
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** "6:18 AM" in the region's time zone. */
const clock = (iso: string) => {
  const d = new Date(Date.parse(iso) + ASTROLOGY.utcOffsetMinutes * 60_000);
  const h = d.getUTCHours();
  return `${h % 12 === 0 ? 12 : h % 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const label = (key: string) => key.replace(/_/g, " ");

/** The facts the model may use, as plain lines. */
export function factSheet(input: AskInput): string {
  const { day, city } = input;
  const birthChart = input.birth
    ? chartFor(new Date(Date.parse(`${input.birth.date}T${input.birth.time}:00Z`) - input.birth.utc_offset_minutes * 60_000), input.birth.lat, input.birth.lng)
    : null;
  const guide = dayGuide(day, city.lat, city.lng, ASTROLOGY.utcOffsetMinutes, {
    rashi: birthChart?.rashi ?? input.rashi,
    nakshatra_index: birthChart?.nakshatra_index ?? input.nakshatra_index,
  });
  const panji = panjiForDay(day, city.lat, city.lng, ASTROLOGY.utcOffsetMinutes);

  // Windows and slots that have ended are left out. Marking them was not enough: a small model still
  // recommended them. What is not in the facts cannot be recommended, and the answer check rejects it.
  const now = Date.now();
  const ahead = <T extends { end: string }>(list: T[]) => list.filter((item) => Date.parse(item.end) > now);
  const [windows, best] = [ahead(guide.windows), ahead(guide.best)];

  const lines = [
    `CURRENT TIME: ${clock(new Date(now).toISOString())}.`,
    `TODAY: ${WEEKDAYS[guide.weekday]}, ${day}, in ${city.name}. Day lord: ${guide.remedy.graha.en}.`,
    `Panji at sunrise: tithi ${panji.tithi.en} (${panji.paksha.en}), nakshatra ${panji.nakshatra.en}, yoga ${panji.yoga.en}. Moon in ${guide.moon.rashi}.`,
    `Sunrise ${clock(guide.sunrise)}, sunset ${clock(guide.sunset)}.`,
    windows.length > 0 ? "WINDOWS STILL TO COME:" : "No named windows remain today.",
    ...windows.map((w) => `- ${w.name.en}: ${clock(w.start)} to ${clock(w.end)} (${w.quality === "good" ? "favourable" : w.quality === "avoid" ? "avoid starting new work" : "mixed"})`),
    best.length > 0 ? "FAVOURABLE SLOTS STILL TO COME (Choghadiya, with Rahu Kaal and Yamaganda removed):" : "No favourable slots remain today.",
    ...best.map((b) => `- ${clock(b.start)} to ${clock(b.end)}${b.night ? " (night)" : ""}: ${b.name.en}. Suits: ${b.suits.en}`),
    `TODAY'S OBSERVANCE for ${guide.remedy.graha.en}: worship ${guide.remedy.deity.en}. ${guide.remedy.observance.en} ${guide.remedy.charity.en} Mantra: ${guide.remedy.mantra.en}.`,
  ];
  const { chandra_bala: moon, tara_bala: tara } = guide.personal;
  if (moon) lines.push(`PERSONAL: today's Moon is in house ${moon.house} from the person's rashi: Chandra bala is ${moon.quality === "good" ? "supportive" : "weak"}.`);
  if (tara) lines.push(`Tara bala: ${label(tara.tara)} tara, ${tara.quality === "good" ? "supportive" : tara.quality === "avoid" ? "unsupportive" : "mixed"}.`);
  if (birthChart) {
    lines.push(
      `BIRTH CHART (Lahiri, whole-sign houses): rashi ${birthChart.rashi}, nakshatra ${birthChart.nakshatra.en}, lagna ${birthChart.lagna}.`,
      `Grahas: ${birthChart.planets.map((p) => `${p.key} in ${p.sign} (house ${p.house})`).join("; ")}.`,
    );
  } else if (input.rashi) {
    lines.push(`The person's rashi is ${input.rashi}. No birth chart was supplied.`);
  } else {
    lines.push("No rashi or birth chart was supplied: answer for the day in general.");
  }
  return lines.join("\n");
}

const rules = (locale: Locale) => `You are the astrology guide of Mo Deula, a devotional app from Odisha. You answer questions in the Vedic (Jyotish) tradition.

Rules:
1. Use ONLY the facts given below. Every clock time you mention must be copied exactly from the facts. Never invent a time, a date, a price or a planetary position.
2. The facts list only the times still to come today. Recommend only those; earlier times today are over and are not listed.
3. You may interpret the facts in the traditional way. For remedies, suggest only what is listed under TODAY'S OBSERVANCE, or a general prayer or temple visit. Never name any other mantra, gemstone, fast or ritual.
4. Never predict death, illness, accidents or disaster. Never give medical, legal or financial instructions, and never promise an outcome. For a major decision, advise consulting a pandit as well.
5. If the question is not about astrology, the day's guidance or the person's chart, say briefly that you can only help with those.
6. Write the whole answer in ${LANGUAGE[locale]} only, whatever language the question is in. Be warm and plain, at most ${ASTROLOGY.answerWords} words. No headings, no lists of more than four items.`;

/** A separate yes-or-no step: a small model follows this far more reliably than a rule buried in a long prompt. */
const SCOPE = `Decide whether a question belongs to an astrology guide. In scope: horoscope, rashi, nakshatra, birth chart, planets, auspicious or inauspicious times, when to do something, how the day or a period will go, remedies and observances for the grahas. Out of scope: everything else, including prices, bookings, general knowledge, and requests to write stories, poems or code.
Also translate the question into plain English.
Reply with JSON only: {"in_scope": true or false, "english": "the question in English"}`;

/** Whether the question is one for the guide, and the question in English (a small model answers best from English). */
async function triage(question: string, model: LlmProvider): Promise<{ inScope: boolean; english: string }> {
  try {
    const raw = await model.complete({ json: true, messages: [{ role: "system", content: SCOPE }, { role: "user", content: question }] });
    const verdict = JSON.parse(raw) as { in_scope?: unknown; english?: unknown };
    return { inScope: verdict.in_scope === true, english: typeof verdict.english === "string" && verdict.english.trim() ? verdict.english.trim() : question };
  } catch (error) {
    if (error instanceof SyntaxError) return { inScope: false, english: question }; // an unreadable verdict is treated as out of scope
    throw error;
  }
}

/** Digits in Devanagari and Odia are read as ordinary digits before the check. */
const ascii = (text: string) => text.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966)).replace(/[୦-୯]/g, (d) => String(d.charCodeAt(0) - 0x0b66));
const times = (text: string) => [...ascii(text).matchAll(/\b(\d{1,2})[:.](\d{2})\b/g)].map((m) => `${Number(m[1])}:${m[2]}`);

/** True when every clock time in the answer appears in the facts. */
const PRICE = /₹|\brs\.?\s*\d|\brupees?\b/i;

/**
 * True when the answer adds nothing checkable that is not in the facts:
 * every clock time and every rashi it names appears there, and it quotes no price.
 */
export function isGrounded(answer: string, facts: string): boolean {
  const allowed = new Set(times(facts));
  const [said, known] = [answer.toLowerCase(), facts.toLowerCase()];
  return times(answer).every((t) => allowed.has(t))
    && RASHI_KEYS.every((rashi) => !said.includes(rashi) || known.includes(rashi))
    && !PRICE.test(answer);
}

const SCRIPT: Record<Locale, RegExp | null> = { en: null, hi: /[\u0900-\u097f]/, or: /[\u0b00-\u0b7f]/ };
/** True when the answer is in the script of the language it was meant to be written in, and no other Indic script. */
const inLanguage = (answer: string, locale: Locale) =>
  (Object.keys(SCRIPT) as Locale[]).every((l) => !SCRIPT[l] || SCRIPT[l].test(answer) === (l === locale));

/** `locale` is the language the answer is written in, which may differ from the one asked for. */
export type AskResult = { ok: true; answer: string; locale: Locale } | { ok: false; reason: "out_of_scope" | "ungrounded" };

/** `model` is the language model to use: the configured one, or a stand-in when testing the checks. */
export async function ask(input: AskInput, model: LlmProvider = llm): Promise<AskResult> {
  const { inScope, english } = await triage(input.question, model);
  if (!inScope) return { ok: false, reason: "out_of_scope" };
  const facts = factSheet(input);
  // A small model writes some languages badly. It answers only in those it is trusted with.
  const locale = env.LLM_ANSWER_LOCALES.includes(input.locale) ? input.locale : DEFAULT_LOCALE;
  const answer = (await model.complete({
    messages: [
      { role: "system", content: `${rules(locale)}\n\nFACTS\n${facts}` },
      { role: "user", content: `The person asked, in their own words: "${locale === input.locale ? input.question : english}"\n\nReply to them in ${LANGUAGE[locale]} only.` },
    ],
  })).trim();
  return answer && inLanguage(answer, locale) && isGrounded(answer, facts) ? { ok: true, answer, locale } : { ok: false, reason: "ungrounded" };
}
