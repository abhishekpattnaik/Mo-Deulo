/**
 * ⚠️ SAMPLE Rashifal. Values are generated from the sign and the period so
 * they are stable for a given day, week, month or year, but they are NOT
 * astrological calculations. Real content is written or licensed in Phase 2
 * and calculated from transits in Phase 6.
 */
import { WEEKDAYS, type Weekday } from "@modeula/ui-tokens";
import { RASHIFAL } from "@/config";
import { RASHI_KEYS, type RashiKey } from "@/core/catalog";

export type Period = (typeof RASHIFAL.periods)[number];
export const SCORE_KEYS = ["career_finance", "family", "health_peace", "spiritual"] as const;
export type ScoreKey = (typeof SCORE_KEYS)[number];

export interface Reading {
  scores: Record<ScoreKey, number>;
  luckyColour: Weekday;
  luckyNumber: number;
  muhurat: string;
  /** Index into the translated `rashifal.readings` list. */
  readingIndex: number;
}

const READING_COUNT = 6;
const MIN_SCORE = 48;
const SCORE_SPREAD = 46;

/** A number that identifies the current day, week, month or year. */
function periodNumber(period: Period, now: Date): number {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
  if (period === "daily") return day;
  if (period === "weekly") return Math.floor(day / 7);
  if (period === "monthly") return now.getFullYear() * 12 + now.getMonth();
  return now.getFullYear();
}

/** Small deterministic pseudo-random generator, so a reading does not change on re-render. */
function seeded(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s ^ (s << 13)) >>> 0;
    s = (s ^ (s >>> 17)) >>> 0;
    s = (s ^ (s << 5)) >>> 0;
    return s / 4294967296;
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

export function getReading(rashi: RashiKey, period: Period, now = new Date()): Reading {
  const rand = seeded(periodNumber(period, now) * 31 + RASHI_KEYS.indexOf(rashi) * 7 + RASHIFAL.periods.indexOf(period) + 1);
  const score = () => MIN_SCORE + Math.floor(rand() * SCORE_SPREAD);
  const startHour = 6 + Math.floor(rand() * 10);
  return {
    scores: { career_finance: score(), family: score(), health_peace: score(), spiritual: score() },
    luckyColour: WEEKDAYS[Math.floor(rand() * WEEKDAYS.length)],
    luckyNumber: 1 + Math.floor(rand() * 9),
    muhurat: `${pad(startHour)}:${pad(Math.floor(rand() * 4) * 15)} – ${pad(startHour + 1)}:${pad(Math.floor(rand() * 4) * 15)}`,
    readingIndex: Math.floor(rand() * READING_COUNT),
  };
}
