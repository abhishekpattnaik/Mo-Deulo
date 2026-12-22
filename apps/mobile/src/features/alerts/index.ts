import { ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { AlertTapHandler } from "./AlertTapHandler";
import { syncAlerts } from "./data/alerts";
import { locales } from "./locales";

export { AlertsScreen } from "./AlertsScreen";

export const alertsFeature: FeatureModule = {
  key: "alerts",
  locales,
  settingsLink: { labelKey: "alerts.settingsLink", icon: "notifications", route: ROUTES.alerts },
  sync: syncAlerts,
  // Listens for a tapped alert on every screen and opens Darshan on its temple.
  Overlay: AlertTapHandler,
};
