import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { LocaleSchema, type Locale } from "@modeula/shared-types";
import type { Weekday } from "@modeula/ui-tokens";
import { DEFAULTS, STORAGE_KEYS } from "@/config";
import i18n from "@/core/i18n";

export interface Prefs {
  locale: Locale;
  cityId: string | null;
  rashi: string | null;
  luckyEnabled: boolean;
  /** Sample build only: force a weekday palette to preview all 7 themes. */
  previewWeekday: Weekday | null;
}

interface PrefsCtx extends Prefs {
  hydrated: boolean;
  setLocale: (l: Locale) => void;
  setCity: (id: string | null) => void;
  setRashi: (rashi: string | null) => void;
  setLuckyEnabled: (on: boolean) => void;
  setPreviewWeekday: (d: Weekday | null) => void;
}

function deviceLocale(): Locale {
  const parsed = LocaleSchema.safeParse(getLocales()[0]?.languageCode);
  return parsed.success ? parsed.data : DEFAULTS.locale;
}

const INITIAL: Prefs = {
  locale: DEFAULTS.locale, cityId: null, rashi: null,
  luckyEnabled: DEFAULTS.luckyColourEnabled, previewWeekday: null,
};

const Ctx = createContext<PrefsCtx | null>(null);

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(INITIAL);

  useEffect(() => {
    (async () => {
      let next: Prefs = { ...INITIAL, locale: deviceLocale() };
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEYS.prefs);
        if (raw) next = { ...next, ...JSON.parse(raw), previewWeekday: null };
      } catch {
        // corrupt or unavailable storage: fall back to defaults
      }
      await i18n.changeLanguage(next.locale);
      setPrefs(next);
      setHydrated(true);
    })();
  }, []);

  const update = useCallback((patch: Partial<Prefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      AsyncStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  // Setters are stable, so components that only call them never re-render for other changes.
  const setters = useMemo(() => ({
    // A language switch touches ONLY the locale: city, temple and any booking in
    // progress live elsewhere and are never reset here.
    setLocale: (locale: Locale) => { void i18n.changeLanguage(locale); update({ locale }); },
    setCity: (cityId: string | null) => update({ cityId }),
    setRashi: (rashi: string | null) => update({ rashi }),
    setLuckyEnabled: (luckyEnabled: boolean) => update({ luckyEnabled }),
    setPreviewWeekday: (previewWeekday: Weekday | null) => update({ previewWeekday }),
  }), [update]);

  const value = useMemo<PrefsCtx>(() => ({ ...prefs, hydrated, ...setters }), [prefs, hydrated, setters]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): PrefsCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs must be used inside PrefsProvider");
  return v;
}
