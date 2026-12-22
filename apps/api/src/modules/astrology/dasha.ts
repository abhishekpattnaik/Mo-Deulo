/**
 * Vimshottari Dasha and the day's transits (gochar).
 *
 * Dasha: the 120-year cycle of nine planetary periods. The Moon's nakshatra
 * at birth names the first period, and how far the Moon had moved through
 * that nakshatra says how much of the period was already spent. Each period
 * (mahadasha) divides into nine sub-periods (antardasha) in the same order,
 * each in proportion to its own lord's years. A year is 365.25 days.
 *
 * Transits: where each graha is now, and which house that is counted from the
 * person's rashi and lagna. Sade Sati is Saturn passing through the sign
 * before, the sign of, and the sign after the birth rashi.
 *
 * Calculated values, not yet reviewed by an astrologer.
 */
import { grahaLongitudes, moonSiderealAt } from "./engine.js";
import { RASHI_KEYS } from "./names.js";

/** The nine lords in Vimshottari order with their years. The order also runs through the nakshatras from Ashwini. */
export const DASHA_LORDS = [
  ["ketu", 7], ["venus", 20], ["sun", 6], ["moon", 10], ["mars", 7], ["rahu", 18], ["jupiter", 16], ["saturn", 19], ["mercury", 17],
] as const;
const CYCLE_YEARS = 120;
const YEAR_MS = 365.25 * 86_400_000;
const NAKSHATRA_SPAN = 360 / 27;
const SIGN_SPAN = 30;
const HOUR_MS = 3_600_000;

export interface Period { lord: string; start: string; end: string }
const period = (lord: string, start: number, end: number): Period => ({ lord, start: new Date(start).toISOString(), end: new Date(end).toISOString() });

/** The nine sub-periods of one mahadasha, beginning with its own lord. */
function antardashas(lordIndex: number, start: number): Period[] {
  const years = DASHA_LORDS[lordIndex]![1];
  let at = start;
  return Array.from({ length: DASHA_LORDS.length }, (_, i) => {
    const [lord, subYears] = DASHA_LORDS[(lordIndex + i) % DASHA_LORDS.length]!;
    const end = at + ((years * subYears) / CYCLE_YEARS) * YEAR_MS;
    const sub = period(lord, at, end);
    at = end;
    return sub;
  });
}

/**
 * The Vimshottari Dasha for a birth. `moonLongitude` is the Moon's sidereal
 * longitude at birth; `now` picks out the period running at that moment.
 */
export function vimshottari(birth: Date, moonLongitude: number, now: Date = new Date()) {
  const first = Math.floor(moonLongitude / NAKSHATRA_SPAN) % DASHA_LORDS.length;
  const spent = (moonLongitude % NAKSHATRA_SPAN) / NAKSHATRA_SPAN; // share of the first period over at birth
  let start = birth.getTime() - spent * DASHA_LORDS[first]![1] * YEAR_MS;

  const mahadashas = Array.from({ length: DASHA_LORDS.length }, (_, i) => {
    const index = (first + i) % DASHA_LORDS.length;
    const [lord, years] = DASHA_LORDS[index]!;
    const end = start + years * YEAR_MS;
    const maha = { ...period(lord, start, end), index, from: start, to: end };
    start = end;
    return maha;
  });

  const at = now.getTime();
  const running = mahadashas.find((m) => at >= m.from && at < m.to);
  const subs = running ? antardashas(running.index, running.from) : [];
  return {
    /** How much of the first period remained at birth, in years. */
    balance_years: Math.round((1 - spent) * DASHA_LORDS[first]![1] * 100) / 100,
    mahadashas: mahadashas.map(({ lord, start: s, end }) => ({ lord, start: s, end })),
    /** The period running now, with its sub-periods. Null beyond the 120-year cycle. */
    current: running
      ? {
          mahadasha: period(running.lord, running.from, running.to),
          antardasha: subs.find((s) => at >= Date.parse(s.start) && at < Date.parse(s.end)) ?? null,
          antardashas: subs,
        }
      : null,
  };
}

/** The Dasha for a birth moment, from the Moon's position at that moment. */
export const dashaFor = (birth: Date, now: Date = new Date()) => vimshottari(birth, moonSiderealAt(birth), now);

const SADE_SATI = { 12: "rising", 1: "peak", 2: "setting" } as const;
const signOf = (key: string | undefined) => (key ? RASHI_KEYS.indexOf(key as (typeof RASHI_KEYS)[number]) : -1);
const houseFrom = (sign: number, from: number) => (from < 0 ? null : ((sign - from + 12) % 12) + 1);

/** Where the grahas are at `moment`, and what that means counted from a person's rashi and lagna. */
export function transits(moment: Date, natal: { rashi?: string; lagna?: string } = {}) {
  const later = new Map(grahaLongitudes(new Date(moment.getTime() + HOUR_MS)).map((g) => [g.key, g.lon]));
  const [moon, lagna] = [signOf(natal.rashi), signOf(natal.lagna)];
  const grahas = grahaLongitudes(moment).map(({ key, lon }) => {
    const sign = Math.floor(lon / SIGN_SPAN);
    // A graha is retrograde when its longitude is falling. The difference is taken the short way round the circle.
    const moved = ((later.get(key)! - lon + 540) % 360) - 180;
    return {
      key, sign: RASHI_KEYS[sign]!, degree: Math.round((lon % SIGN_SPAN) * 100) / 100, retrograde: moved < 0,
      house_from_rashi: houseFrom(sign, moon), house_from_lagna: houseFrom(sign, lagna),
    };
  });
  const saturn = grahas.find((g) => g.key === "saturn")!.house_from_rashi;
  return {
    at: moment.toISOString(),
    grahas,
    /** The stage of Sade Sati, or null when Saturn is elsewhere or no rashi was given. */
    sade_sati: saturn !== null && saturn in SADE_SATI ? SADE_SATI[saturn as keyof typeof SADE_SATI] : null,
  };
}
