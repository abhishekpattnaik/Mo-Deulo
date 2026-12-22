import { ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { PanjiTodayWidget } from "./components/PanjiTodayWidget";
import { locales } from "./locales";

export { PanjiScreen } from "./PanjiScreen";
export { getPanjiLuckyColour } from "./data/api";

export const panjiFeature: FeatureModule = {
  key: "panji",
  locales,
  quickAction: { labelKey: "panji.title", icon: "calendar", gradient: "feature_panji", route: ROUTES.panji },
  TodayWidget: PanjiTodayWidget,
  todayOrder: 10,
};
