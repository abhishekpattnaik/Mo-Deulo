import type { FeatureModule } from "@/core/feature";
import { locales } from "./locales";

export { TodayScreen } from "./TodayScreen";

export const todayFeature: FeatureModule = { key: "today", locales };
