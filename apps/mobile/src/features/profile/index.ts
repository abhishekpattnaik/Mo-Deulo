import { ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { syncProfile } from "./data/profile";
import { locales } from "./locales";

export { ProfileScreen } from "./ProfileScreen";

export const profileFeature: FeatureModule = {
  key: "profile",
  locales,
  settingsLink: { labelKey: "profile.settingsLink", icon: "people", route: ROUTES.profile },
  // Loading the saved profile at start publishes the family vault to booking forms;
  // if the devotee has agreed, it is also kept mirrored on the server.
  sync: () => syncProfile(),
};
