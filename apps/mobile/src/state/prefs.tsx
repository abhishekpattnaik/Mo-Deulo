import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Locale } from "@modeula/shared-types";
import type { Weekday } from "@modeula/ui-tokens";
import i18n from "@/i18n";

const KEY = "modeula.prefs.v1";

export interface Prefs {
  locale: Locale;
  cityId: string | null;
  rashi: string | null;
  luckyEnabled: boolean;
  /** Mock-build only: force a weekday palette to preview all 7 themes. */
  previewWeekday: Weekday | null;
}

interface PrefsCtx extends Prefs {
  hydrated: boolean;
  setLocale: (l: Locale) => void;
  setCity: (id: string | null) => void;
  setLuckyEnabled: (on: boolean) => void;
  setPreviewWeekday: (d: Weekday | null) => void;
}

function deviceLocale(): Locale {
  const code = getLocales()[0]?.languageCode;
  return code === "or" || code === "hi" ? code : "en";
}

const Ctx = createContext<PrefsCtx | null>(null);

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>({
    locale: "en", cityId: null, rashi: null, luckyEnabled: true, previewWeekday: null,
  });

  useEffect(() => {
    (async () => {
      let next: Prefs = { ...prefs, locale: deviceLocale() };
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) next = { ...next, ...JSON.parse(raw), previewWeekday: null };
      } catch {
        // corrupt / unavailable storage: fall back to defaults
      }
      await i18n.changeLanguage(next.locale);
      setPrefs(next);
      setHydrated(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = useCallback((patch: Partial<Prefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<PrefsCtx>(() => ({
    ...prefs,
    hydrated,
    // Language switch touches ONLY locale: city, temple and any in-progress
    // booking state live elsewhere and are never reset here.
    setLocale: (locale) => { void i18n.changeLanguage(locale); update({ locale }); },
    setCity: (cityId) => update({ cityId }),
    setLuckyEnabled: (luckyEnabled) => update({ luckyEnabled }),
    setPreviewWeekday: (previewWeekday) => update({ previewWeekday }),
  }), [prefs, hydrated, update]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): PrefsCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs must be used inside PrefsProvider");
  return v;
}
