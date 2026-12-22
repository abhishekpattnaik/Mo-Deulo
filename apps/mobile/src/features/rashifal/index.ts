import type { FeatureModule } from "@/core/feature";
import { RashifalTodayWidget } from "./components/RashifalTodayWidget";
import { AskScreen } from "./AskScreen";
import { DayGuideScreen } from "./DayGuideScreen";
import { KundliScreen } from "./KundliScreen";
import { locales } from "./locales";
import { RashifalScreen } from "./RashifalScreen";

export const rashifalFeature: FeatureModule = {
  key: "rashifal",
  locales,
  TodayWidget: RashifalTodayWidget,
  todayOrder: 5,
  segments: [
    { host: "astrology", key: "today", labelKey: "rashifal.today", Component: DayGuideScreen },
    { host: "astrology", key: "ask", labelKey: "rashifal.askTab", Component: AskScreen },
    { host: "astrology", key: "rashifal", labelKey: "rashifal.title", Component: RashifalScreen },
    { host: "astrology", key: "kundli", labelKey: "rashifal.kundli", Component: KundliScreen },
  ],
};
