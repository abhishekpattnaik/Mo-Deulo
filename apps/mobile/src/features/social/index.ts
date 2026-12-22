import { ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { syncSocial } from "@/core/social";
import { locales } from "./locales";

export { MyPublicProfileScreen } from "./MyPublicProfileScreen";
export { PeopleScreen } from "./PeopleScreen";
export { PersonScreen } from "./PersonScreen";

/**
 * Devotees' public profiles and following each other. The shared state (the
 * devotee's own profile, who they follow, the post card) is in core/social,
 * because the feed needs it too.
 */
export const socialFeature: FeatureModule = {
  key: "social",
  locales,
  settingsLink: { labelKey: "social.settingsLink", icon: "person-circle", route: ROUTES.myPublicProfile },
  sync: () => syncSocial(),
};
