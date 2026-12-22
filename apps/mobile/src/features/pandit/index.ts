import { ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { locales } from "./locales";

export { PanditScreen } from "./PanditScreen";

/** For pandits: their profile and their requests to be listed at temples. Opened from Settings. */
export const panditFeature: FeatureModule = {
  key: "pandit",
  locales,
  settingsLink: { labelKey: "pandit.settingsLink", icon: "ribbon", route: ROUTES.pandit },
};
