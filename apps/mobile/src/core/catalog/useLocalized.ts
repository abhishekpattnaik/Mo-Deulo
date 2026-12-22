import { useCallback } from "react";
import type { LocalizedText } from "@modeula/shared-types";
import { DEFAULTS } from "@/config";
import { usePrefs } from "@/core/prefs/PrefsProvider";

/** Picks the current-language string from data content, falling back to the default language, then English (always present). */
export function useLocalized() {
  const { locale } = usePrefs();
  return useCallback((text: LocalizedText) => text[locale] ?? text[DEFAULTS.locale] ?? text.en, [locale]);
}
