import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import type { Locale } from "@modeula/shared-types";
import en from "./locales/en.json";
import or from "./locales/or.json";
import hi from "./locales/hi.json";

export const LOCALES: { code: Locale; native: string }[] = [
  { code: "or", native: "ଓଡ଼ିଆ" },
  { code: "hi", native: "हिन्दी" },
  { code: "en", native: "English" },
];

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, or: { translation: or }, hi: { translation: hi } },
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
  returnObjects: true,
});

export default i18n;
