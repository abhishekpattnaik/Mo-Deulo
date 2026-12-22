import type { Locale } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { DISPLAY_FONT, FONT_FAMILY, FONT_WEIGHT_SUFFIX, INDIC_LINE_HEIGHT_FACTOR } from "@/config";

type Weight = keyof typeof FONT_WEIGHT_SUFFIX;

/** Custom fonts need one family per weight (fontWeight alone is unreliable on Android). */
export const fontFamily = (locale: Locale, weight: Weight) => `${FONT_FAMILY[locale]}_${FONT_WEIGHT_SUFFIX[weight]}`;

export type TextVariant = keyof typeof tokens.typography.scale;
const VARIANTS = Object.keys(tokens.typography.scale) as TextVariant[];
const LOCALES = Object.keys(FONT_FAMILY) as Locale[];

function build(variant: TextVariant, locale: Locale) {
  const s = tokens.typography.scale[variant];
  return {
    // Screen titles are set in the serif display face.
    fontFamily: variant === "display" ? DISPLAY_FONT[locale] : fontFamily(locale, s.weight as Weight),
    fontSize: s.size,
    lineHeight: locale === "en" ? s.lineHeight : Math.round(s.lineHeight * INDIC_LINE_HEIGHT_FACTOR),
    ...(variant === "price" ? { fontVariant: ["tabular-nums" as const] } : null),
  };
}

// Built once: every text style for every script, so rendering text allocates nothing.
const TABLE = Object.fromEntries(
  LOCALES.map((l) => [l, Object.fromEntries(VARIANTS.map((v) => [v, build(v, l)]))]),
) as Record<Locale, Record<TextVariant, ReturnType<typeof build>>>;

export const textStyle = (variant: TextVariant, locale: Locale) => TABLE[locale][variant];
