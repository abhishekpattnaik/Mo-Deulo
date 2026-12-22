import React, { createContext, useContext, useMemo } from "react";
import {
  neutralTheme, resolveLuckyTheme, tokens, weekdayTheme, type LuckyTheme, type Weekday,
} from "@modeula/ui-tokens";
import { getPanjiEntry } from "@/mocks/api";
import { usePrefs } from "@/state/prefs";
import { DEFAULT_CITY_ID } from "@/mocks/temples";

export interface Theme {
  colors: typeof tokens.colors;
  /** The ONLY lucky-tinted values. Everything else comes from `colors`. */
  accent: LuckyTheme;
  /** Key of the active palette, for the localized label (lucky.<key>). null = brand default / frozen. */
  luckyKey: Weekday | null;
  luckySource: "panji" | "weekday" | "off" | "preview";
  frozen: boolean;
}

const brandAccent: LuckyTheme = {
  label: "Brand",
  accent_primary: tokens.brand.default_accent,
  accent_soft_bg: tokens.brand.default_accent_soft,
  accent_border: tokens.brand.default_accent_border,
  on_accent_text: "#FFFFFF",
};

const ThemeCtx = createContext<Theme>({
  colors: tokens.colors, accent: brandAccent, luckyKey: null, luckySource: "off", frozen: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { cityId, rashi, luckyEnabled, previewWeekday } = usePrefs();

  const theme = useMemo<Theme>(() => {
    const base = { colors: tokens.colors, frozen: false };
    if (!luckyEnabled) return { ...base, accent: brandAccent, luckyKey: null, luckySource: "off" };
    if (previewWeekday) {
      return { ...base, accent: weekdayTheme(previewWeekday), luckyKey: previewWeekday, luckySource: "preview" };
    }
    const now = new Date();
    const panji = getPanjiEntry(now, cityId ?? DEFAULT_CITY_ID);
    const { theme: accent, source } = resolveLuckyTheme({
      date: now,
      hasCityOrRashi: cityId !== null || rashi !== null,
      panjiLuckyColour: panji?.lucky_colour,
    });
    const luckyKey = (Object.keys(tokens.lucky_colour_themes) as Weekday[])
      .find((k) => tokens.lucky_colour_themes[k] === accent) ?? null;
    return { ...base, accent, luckyKey, luckySource: source };
  }, [cityId, rashi, luckyEnabled, previewWeekday]);

  return <ThemeCtx.Provider value={theme}>{children}</ThemeCtx.Provider>;
}

/**
 * Wrap UPI checkout, payment receipts, refund/error states and the YouTube
 * player in <ThemeScope freezeTheme> so they always render in neutral,
 * accessible colours regardless of the day's lucky colour.
 */
export function ThemeScope({ freezeTheme = false, children }: { freezeTheme?: boolean; children: React.ReactNode }) {
  const parent = useContext(ThemeCtx);
  const value = useMemo<Theme>(
    () => (freezeTheme ? { ...parent, accent: neutralTheme, luckyKey: null, frozen: true } : parent),
    [freezeTheme, parent],
  );
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
