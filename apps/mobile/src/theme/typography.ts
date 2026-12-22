import type { Locale } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";

type Weight = "400" | "500" | "600" | "700";
const SUFFIX: Record<Weight, string> = { "400": "400Regular", "500": "500Medium", "600": "600SemiBold", "700": "700Bold" };
const FAMILY: Record<Locale, string> = { en: "PlusJakartaSans", or: "NotoSansOriya", hi: "NotoSansDevanagari" };

/** Custom fonts need one family per weight (fontWeight alone is unreliable on Android). */
export const fontFamily = (locale: Locale, weight: Weight) => `${FAMILY[locale]}_${SUFFIX[weight]}`;

export type TextVariant = keyof typeof tokens.typography.scale;

export function textStyle(variant: TextVariant, locale: Locale) {
  const s = tokens.typography.scale[variant];
  // Indic scripts have taller conjuncts/matras: give them extra line height.
  const lineHeight = locale === "en" ? s.lineHeight : Math.round(s.lineHeight * 1.2);
  return {
    fontFamily: fontFamily(locale, s.weight as Weight),
    fontSize: s.size,
    lineHeight,
    ...(variant === "price" ? { fontVariant: ["tabular-nums" as const] } : null),
  };
}
