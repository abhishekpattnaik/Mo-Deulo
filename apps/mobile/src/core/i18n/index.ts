import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import type { Locale } from "@modeula/shared-types";
import { DEFAULTS } from "@/config";
import en from "./locales/en.json";
import hi from "./locales/hi.json";
import or from "./locales/or.json";

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, or: { translation: or }, hi: { translation: hi } },
  lng: DEFAULTS.locale,
  fallbackLng: DEFAULTS.locale,
  interpolation: { escapeValue: false },
  returnObjects: true,
});

/** Adds a feature's strings under its own top-level key, e.g. t("panji.title"). */
export function registerFeatureLocales(key: string, locales: Record<Locale, Record<string, unknown>>) {
  (Object.keys(locales) as Locale[]).forEach((lng) => {
    i18n.addResourceBundle(lng, "translation", { [key]: locales[lng] }, true, true);
  });
}

export default i18n;
