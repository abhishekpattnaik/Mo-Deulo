import { ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { DarshanTodayWidget } from "./components/DarshanTodayWidget";
import { syncDarshan } from "./data/api";
import { locales } from "./locales";

export { DarshanScreen } from "./DarshanScreen";

export const darshanFeature: FeatureModule = {
  key: "darshan",
  locales,
  quickAction: { labelKey: "darshan.title", icon: "videocam", gradient: "feature_darshan", route: ROUTES.darshan },
  TodayWidget: DarshanTodayWidget,
  todayOrder: 10,
  sync: () => syncDarshan(),
};
