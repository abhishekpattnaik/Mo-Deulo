import tokensJson from "../tokens.json";

/** The single source of every design value: colours, gradients, shadows, type, spacing. */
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
export const neutralTheme: LuckyTheme = tokens.neutral_theme;

/** Brand accent, used when the Lucky Colour theme is switched off. */
export const brandTheme: LuckyTheme = {
  label: "Brand",
  accent_primary: tokens.brand.default_accent,
  accent_soft_bg: tokens.brand.default_accent_soft,
  accent_border: tokens.brand.default_accent_border,
  on_accent_text: tokens.colors.on_dark,
};

export type GradientName = keyof typeof tokens.gradients;
type GradientStops = readonly [string, string, ...string[]];
/** Gradient stops typed the way gradient components expect (at least two colours). */
export const gradient = (name: GradientName): GradientStops =>
  tokens.gradients[name] as unknown as GradientStops;

export type ShadowName = keyof typeof tokens.shadow;

export const weekdayTheme = (day: Weekday): LuckyTheme =>
  tokens.lucky_colour_themes[day];

export function weekdayOf(date: Date): Weekday {
  return WEEKDAYS[date.getDay()];
}

/**
 * Precedence: a Panji entry's lucky_colour wins when the user has selected a
 * city/rashi; otherwise fall back to the day-of-week palette.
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
