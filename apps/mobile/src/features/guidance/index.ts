import type { FeatureModule } from "@/core/feature";
import { GuidanceTodayWidget } from "./components/GuidanceTodayWidget";
import { locales } from "./locales";

export const guidanceFeature: FeatureModule = { key: "guidance", locales, TodayWidget: GuidanceTodayWidget, todayOrder: 40 };
