import { ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { locales } from "./locales";

export { TempleScreen } from "./TempleScreen";

export const templeFeature: FeatureModule = {
  key: "temple",
  locales,
  quickAction: { labelKey: "temple.shortTitle", icon: "color-palette", gradient: "feature_temple", route: ROUTES.temple },
};
