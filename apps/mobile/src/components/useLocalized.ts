import { useCallback } from "react";
import type { LocalizedText } from "@modeula/shared-types";
import { usePrefs } from "@/state/prefs";

/** Picks the current-locale string from API/mock content, falling back to English. */
export function useLocalized() {
  const { locale } = usePrefs();
  return useCallback((text: LocalizedText) => text[locale] ?? text.en, [locale]);
}
