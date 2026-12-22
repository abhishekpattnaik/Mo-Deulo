import type { FeatureModule } from "@/core/feature";
import { RoutineTodayWidget } from "./components/RoutineTodayWidget";
import { syncRoutine } from "./data/routine";
import { locales } from "./locales";

export const routineFeature: FeatureModule = { key: "routine", locales, TodayWidget: RoutineTodayWidget, todayOrder: 70, sync: syncRoutine };
