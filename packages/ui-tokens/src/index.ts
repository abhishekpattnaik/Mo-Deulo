import tokensJson from "../tokens.json";

export const tokens = tokensJson;

export type Weekday =
  | "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";

export const WEEKDAYS: Weekday[] = [
  "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday",
];

/** The only 4 values Lucky Colour is allowed to tint (+ on_accent_text for legibility). */
export interface LuckyTheme {
  label: string;
  accent_primary: string;
  accent_soft_bg: string;
  accent_border: string;
  on_accent_text: string;
}

/** Neutral palette used when freezeTheme is on (UPI, receipts, errors, YouTube). */
export const neutralTheme: LuckyTheme = {
  label: "Neutral",
  accent_primary: "#1F1610",
  accent_soft_bg: tokens.colors.bg_subtle,
  accent_border: tokens.colors.border_default,
  on_accent_text: "#FFFFFF",
};

export const weekdayTheme = (day: Weekday): LuckyTheme =>
  tokens.lucky_colour_themes[day];

export function weekdayOf(date: Date): Weekday {
  return WEEKDAYS[date.getDay()];
}

/**
 * Precedence (decision #8): a Panji entry's lucky_colour wins when the user has
 * selected a city/rashi; otherwise fall back to the day-of-week palette.
 * `panjiLuckyColour` is a weekday-palette key (e.g. "friday") or undefined.
 */
export function resolveLuckyTheme(opts: {
  date: Date;
  hasCityOrRashi: boolean;
  panjiLuckyColour?: Weekday;
}): { key: Weekday; theme: LuckyTheme; source: "panji" | "weekday" } {
  if (opts.hasCityOrRashi && opts.panjiLuckyColour) {
    return { key: opts.panjiLuckyColour, theme: weekdayTheme(opts.panjiLuckyColour), source: "panji" };
  }
  const key = weekdayOf(opts.date);
  return { key, theme: weekdayTheme(key), source: "weekday" };
}
