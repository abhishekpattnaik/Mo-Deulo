import type { FeatureModule } from "@/core/feature";
import { RashifalTodayWidget } from "./components/RashifalTodayWidget";
import { KundliScreen } from "./KundliScreen";
import { locales } from "./locales";
import { RashifalScreen } from "./RashifalScreen";

export const rashifalFeature: FeatureModule = {
  key: "rashifal",
  locales,
  TodayWidget: RashifalTodayWidget,
  todayOrder: 5,
  segments: [
    { host: "panji", key: "rashifal", labelKey: "rashifal.title", Component: RashifalScreen },
    { host: "panji", key: "kundli", labelKey: "rashifal.kundli", Component: KundliScreen },
  ],
};
