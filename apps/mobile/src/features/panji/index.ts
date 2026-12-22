import React from "react";
import { ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { PanjiTodayWidget } from "./components/PanjiTodayWidget";
import { syncPanji } from "./data/api";
import { locales } from "./locales";
import { PANJI_PAGE } from "./pages";
import { PanjiScreen } from "./PanjiScreen";

export { PanjiScreen } from "./PanjiScreen";
export { getPanjiLuckyColour, usePanjiData } from "./data/api";

/** The Panji as a page of the Astrology tab: no header of its own. */
const PanjiPage = () => React.createElement(PanjiScreen, { embedded: true });

export const panjiFeature: FeatureModule = {
  key: "panji",
  locales,
  quickAction: { labelKey: "panji.title", icon: "calendar", gradient: "feature_panji", route: ROUTES.panji },
  TodayWidget: PanjiTodayWidget,
  todayOrder: 20,
  segments: [{ host: "astrology", key: PANJI_PAGE, labelKey: "panji.title", Component: PanjiPage }],
  sync: ({ cityId }) => syncPanji(cityId),
};
