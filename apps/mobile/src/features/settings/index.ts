import type { FeatureModule } from "@/core/feature";
import { locales } from "./locales";

export { SettingsScreen } from "./SettingsScreen";

export const settingsFeature: FeatureModule = { key: "settings", locales };
