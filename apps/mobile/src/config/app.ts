import type { Locale } from "@modeula/shared-types";

export const APP = {
  /** Official share-card and receipt footer. Identical in every language. */
  footerLatin: "Booked via Mo Deula",
  footerOdia: "ମୋ ଦେଉଳ",
  /** Footer for share cards that are not bookings (Tithi, Lucky Colour, Festival). */
  shareFooter: "Mo Deula (ମୋ ଦେଉଳ)",
  accessibilityName: "Mo Deula",
} as const;

/** Every key written to device storage. Bump the version suffix to invalidate old data. */
export const STORAGE_KEYS = {
  prefs: "modeula.prefs.v1",
  bookings: "modeula.bookings.v1",
  mandir: "modeula.mandir.v1",
  session: "modeula.session.v1",
  profile: "modeula.profile.v1",
  library: "modeula.library.v1",
  routine: "modeula.routine.v1",
  alerts: "modeula.alerts.v1",
  follows: "modeula.follows.v1",
  searches: "modeula.searches.v1",
  /** Prefix for server data saved for offline use; the dataset name is appended. */
  cachePrefix: "modeula.cache.v1.",
} as const;

/** Languages in the order they appear in the switcher, each named in its own script. */
export const LOCALES: { code: Locale; native: string }[] = [
  { code: "or", native: "ଓଡ଼ିଆ" },
  { code: "hi", native: "हिन्दी" },
  { code: "en", native: "English" },
];

export const DEFAULTS = {
  /** Used when the device language is not one we support. */
  locale: "en" as Locale,
  /** City whose data is shown before the devotee picks one. */
  cityId: "bhubaneswar",
  luckyColourEnabled: true,
} as const;

export const FORMAT = {
  /** Locale used for digits, grouping and clock times. */
  numberLocale: "en-IN",
  currencySymbol: "₹",
  paisePerRupee: 100,
} as const;

/** Font family prefix per script. Weights are appended, e.g. NotoSansOriya_600SemiBold. */
export const FONT_FAMILY: Record<Locale, string> = {
  en: "PlusJakartaSans",
  or: "NotoSansOriya",
  hi: "NotoSansDevanagari",
};
/**
 * The serif used for screen titles. It has Latin letters only, so Odia and
 * Hindi titles use the bold weight of their own family.
 */
export const DISPLAY_FONT: Record<Locale, string> = {
  en: "PlayfairDisplay_700Bold",
  or: "NotoSansOriya_700Bold",
  hi: "NotoSansDevanagari_700Bold",
};
export const FONT_WEIGHT_SUFFIX = {
  "400": "400Regular",
  "500": "500Medium",
  "600": "600SemiBold",
  "700": "700Bold",
} as const;
/** Indic scripts need taller lines for conjuncts and matras. */
export const INDIC_LINE_HEIGHT_FACTOR = 1.2;

export const STARTUP = {
  /** Dismiss the intro if the video stalls or never starts. */
  safetyTimeoutMs: 12_000,
  fadeMs: 350,
  muted: true,
} as const;
