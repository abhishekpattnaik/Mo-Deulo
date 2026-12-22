/**
 * The day's guidance: which hours suit which kind of work, which to avoid,
 * and how the day sits with a person's own rashi and nakshatra.
 *
 * Everything here is arithmetic on the day's sunrise and sunset and the
 * Moon's position, following the usual Panchang definitions:
 *
 *   Rahu Kaal, Yamaganda, Gulika   one of the eight equal parts of the day, by weekday
 *   Abhijit Muhurat                the eighth of fifteen equal parts of the day (around midday)
 *   Brahma Muhurta                 from 96 to 48 minutes before sunrise
 *   Choghadiya                     eight equal parts of the day and eight of the night
 *   Chandra bala                   the house of today's Moon counted from the birth rashi
 *   Tara bala                      today's nakshatra counted from the birth nakshatra, in nines
 *
 * The values are calculated. A printed regional Panji may follow different
 * conventions, and nothing here has been reviewed by an astrologer yet.
 */
import { skyForDay } from "./engine.js";
import { CHOGHADIYA_NAMES, PURPOSES, REMEDIES, WINDOW_NAMES } from "./guidance.js";
import { NAKSHATRAS, RASHI_KEYS } from "./names.js";

type Quality = "good" | "mixed" | "avoid";
export interface Span { start: string; end: string }

/** The graha that rules each weekday, Sunday first. */
const LORDS = ["surya", "chandra", "mangal", "budh", "guru", "shukra", "shani"] as const;

/** Which eighth of the day (1 to 8) each window takes, Sunday first. */
const DAY_EIGHTH = {
  rahu_kaal: [8, 2, 7, 5, 6, 4, 3],
  yamaganda: [5, 4, 3, 2, 1, 7, 6],
  gulika: [7, 6, 5, 4, 3, 2, 1],
} as const;
/**
 * Rahu Kaal and Yamaganda are avoided for new work. Gulika is not: by
 * tradition what is begun in it tends to repeat, so it is listed as mixed
 * and is not cut out of the favourable slots.
 */
const WINDOW_QUALITY: Record<keyof typeof DAY_EIGHTH, Quality> = { rahu_kaal: "avoid", yamaganda: "avoid", gulika: "mixed" };

/** Choghadiya names in their repeating order by day and by night, and where each weekday starts in that order. */
const DAY_ORDER = ["udveg", "char", "labh", "amrit", "kaal", "shubh", "rog"] as const;
const NIGHT_ORDER = ["shubh", "amrit", "char", "rog", "kaal", "labh", "udveg"] as const;
const DAY_START = [0, 3, 6, 2, 5, 1, 4];
const NIGHT_START = [0, 2, 4, 6, 1, 3, 5];
type Choghadiya = (typeof DAY_ORDER)[number];

/** What each favourable choghadiya is traditionally used for. The other three are avoided for new work. */
const PURPOSE: Partial<Record<Choghadiya, "any" | "ceremony" | "money" | "travel">> = {
  amrit: "any", shubh: "ceremony", labh: "money", char: "travel",
};

const TARAS = ["janma", "sampat", "vipat", "kshema", "pratyak", "sadhana", "naidhana", "mitra", "parama_mitra"] as const;
const TARA_QUALITY: Quality[] = ["mixed", "good", "avoid", "good", "avoid", "good", "avoid", "good", "good"];
/** Houses of the Moon from the birth rashi that are counted as supportive. */
const GOOD_MOON_HOUSES = [1, 3, 6, 7, 10, 11];

const MINUTE = 60_000;
const BRAHMA_START_MIN = 96;
const BRAHMA_END_MIN = 48;
/** A favourable slot shorter than this, after the windows to avoid are cut out, is not worth listing. */
const MIN_SLOT_MIN = 20;

const span = (start: number, end: number): Span => ({ start: new Date(start).toISOString(), end: new Date(end).toISOString() });
const part = (from: number, to: number, parts: number, index: number) => {
  const size = (to - from) / parts;
  return [from + size * index, from + size * (index + 1)] as const;
};

export interface Natal { rashi?: (typeof RASHI_KEYS)[number]; nakshatra_index?: number }

export function dayGuide(day: string, lat: number, lng: number, utcOffsetMinutes: number, natal: Natal = {}) {
  const sky = skyForDay(day, lat, lng, utcOffsetMinutes);
  const [rise, set, nextRise] = [sky.rise.getTime(), sky.set.getTime(), sky.nextRise.getTime()];
  const wd = sky.weekday;

  const eighths = (Object.keys(DAY_EIGHTH) as (keyof typeof DAY_EIGHTH)[]).map((key) => {
    const [a, b] = part(rise, set, 8, DAY_EIGHTH[key][wd]! - 1);
    return { key, name: WINDOW_NAMES[key], quality: WINDOW_QUALITY[key], ...span(a, b), from: a, to: b };
  });
  const avoid = eighths.filter((w) => w.quality === "avoid");

  const windows = [
    { key: "brahma_muhurta", name: WINDOW_NAMES.brahma_muhurta, quality: "good" as Quality, ...span(rise - BRAHMA_START_MIN * MINUTE, rise - BRAHMA_END_MIN * MINUTE) },
    // By tradition Abhijit is not used on a Wednesday.
    ...(wd === 3 ? [] : [{ key: "abhijit", name: WINDOW_NAMES.abhijit, quality: "good" as Quality, ...span(...part(rise, set, 15, 7)) }]),
    ...eighths.map(({ key, name, quality, start, end }) => ({ key, name, quality, start, end })),
  ];

  const slots = (from: number, to: number, order: readonly Choghadiya[], first: number, night: boolean) =>
    Array.from({ length: 8 }, (_, i) => {
      const key = order[(first + i) % order.length]!;
      const [a, b] = part(from, to, 8, i);
      return { key, name: CHOGHADIYA_NAMES[key], quality: (PURPOSE[key] ? "good" : "avoid") as Quality, night, ...span(a, b), from: a, to: b };
    });
  const choghadiya = [...slots(rise, set, DAY_ORDER, DAY_START[wd]!, false), ...slots(set, nextRise, NIGHT_ORDER, NIGHT_START[wd]!, true)];

  // The favourable choghadiya, with Rahu Kaal and Yamaganda cut out of them.
  const best = choghadiya.filter((c) => c.quality === "good").flatMap((c) => {
    let free: (readonly [number, number])[] = [[c.from, c.to]];
    for (const w of avoid) {
      free = free.flatMap(([a, b]) => (w.to <= a || w.from >= b ? [[a, b] as const] : [[a, Math.min(b, w.from)] as const, [Math.max(a, w.to), b] as const]));
    }
    return free.filter(([a, b]) => b - a >= MIN_SLOT_MIN * MINUTE).map(([a, b]) => ({ purpose: PURPOSE[c.key]!, suits: PURPOSES[PURPOSE[c.key]!], choghadiya: c.key, name: c.name, night: c.night, ...span(a, b) }));
  });

  const natalSign = natal.rashi ? RASHI_KEYS.indexOf(natal.rashi) : -1;
  const moonHouse = natalSign >= 0 ? ((sky.moonSign - natalSign + 12) % 12) + 1 : null;
  const tara = natal.nakshatra_index === undefined ? null : (sky.moonNakshatra - natal.nakshatra_index + 27) % 9;

  return {
    date: day,
    /** 0 = Sunday. */
    weekday: wd,
    /** The graha that rules the day: the day's traditional observance follows from it. */
    lord: LORDS[wd]!,
    /** The day's traditional observance for its graha. Draft content awaiting a pandit's review. */
    remedy: { ...REMEDIES[LORDS[wd]!], needs_review: true },
    sunrise: sky.rise.toISOString(),
    sunset: sky.set.toISOString(),
    moon: { rashi: RASHI_KEYS[sky.moonSign]!, nakshatra: NAKSHATRAS[sky.moonNakshatra]! },
    windows,
    choghadiya: choghadiya.map(({ key, name, quality, night, start, end }) => ({ key, name, quality, night, start, end })),
    best,
    personal: {
      chandra_bala: moonHouse === null ? null : { house: moonHouse, quality: (GOOD_MOON_HOUSES.includes(moonHouse) ? "good" : "avoid") as Quality },
      tara_bala: tara === null ? null : { tara: TARAS[tara]!, quality: TARA_QUALITY[tara]! },
    },
  };
}
export type DayGuide = ReturnType<typeof dayGuide>;
