import { ASTRO_PAGES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { RashifalTodayWidget } from "./components/RashifalTodayWidget";
import { AskScreen } from "./AskScreen";
import { DayGuideScreen } from "./DayGuideScreen";
import { KundliScreen } from "./KundliScreen";
import { locales } from "./locales";
import { RashifalScreen } from "./RashifalScreen";

// Panji, the third page, is contributed by the Panji feature.
const [TODAY, ASK, , RASHIFAL, KUNDLI] = ASTRO_PAGES;

export const rashifalFeature: FeatureModule = {
  key: "rashifal",
  locales,
  TodayWidget: RashifalTodayWidget,
  todayOrder: 60,
  segments: [
    { host: "astrology", key: TODAY, labelKey: "rashifal.today", Component: DayGuideScreen },
    { host: "astrology", key: ASK, labelKey: "rashifal.askTab", Component: AskScreen },
    { host: "astrology", key: RASHIFAL, labelKey: "rashifal.title", Component: RashifalScreen },
    { host: "astrology", key: KUNDLI, labelKey: "rashifal.kundli", Component: KundliScreen },
  ],
};
