import React, { createContext, useContext, useMemo } from "react";
import {
  brandTheme, neutralTheme, resolveLuckyTheme, tokens, weekdayTheme, type LuckyTheme, type Weekday,
} from "@modeula/ui-tokens";
import { DEFAULTS } from "@/config";
import { usePrefs } from "@/core/prefs/PrefsProvider";

export interface Theme {
  colors: typeof tokens.colors;
  /** The ONLY lucky-tinted values. Everything else comes from `colors`. */
  accent: LuckyTheme;
  /** Key of the active palette, for the localised label (lucky.<key>). null = brand default or frozen. */
  luckyKey: Weekday | null;
  luckySource: "panji" | "weekday" | "off" | "preview";
  frozen: boolean;
}

/** Supplies the Panji's colour for a day and city. Injected by the app shell, so the theme does not depend on any feature. */
export type LuckyColourSource = (date: Date, cityId: string) => Weekday | undefined;

const ThemeCtx = createContext<Theme>({
  colors: tokens.colors, accent: brandTheme, luckyKey: null, luckySource: "off", frozen: false,
});

interface ProviderProps {
  children: React.ReactNode;
  luckyColourSource?: LuckyColourSource;
  /** Changes whenever the data behind luckyColourSource changes, so the theme is resolved again. */
  luckyColourVersion?: unknown;
}

export function ThemeProvider({ children, luckyColourSource, luckyColourVersion }: ProviderProps) {
  const { cityId, rashi, luckyEnabled, previewWeekday } = usePrefs();

  const theme = useMemo<Theme>(() => {
    const base = { colors: tokens.colors, frozen: false };
    if (!luckyEnabled) return { ...base, accent: brandTheme, luckyKey: null, luckySource: "off" };
    if (previewWeekday) {
      return { ...base, accent: weekdayTheme(previewWeekday), luckyKey: previewWeekday, luckySource: "preview" };
    }
    const now = new Date();
    const { key, theme: accent, source } = resolveLuckyTheme({
      date: now,
      hasCityOrRashi: cityId !== null || rashi !== null,
      panjiLuckyColour: luckyColourSource?.(now, cityId ?? DEFAULTS.cityId),
    });
    return { ...base, accent, luckyKey: key, luckySource: source };
  }, [cityId, rashi, luckyEnabled, previewWeekday, luckyColourSource, luckyColourVersion]);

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
