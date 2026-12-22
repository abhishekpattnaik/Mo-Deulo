import { ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { SocialSheets, syncSocial } from "@/core/social";
import { locales } from "./locales";

export { MyProfileScreen } from "./MyProfileScreen";
export { MyPublicProfileScreen } from "./MyPublicProfileScreen";
export { PeopleScreen } from "./PeopleScreen";
export { PersonScreen } from "./PersonScreen";

/**
 * The Profile tab, other devotees' pages and the form for one's own public
 * profile. The shared state (the devotee's own profile, who they follow, the
 * post card and its sheets) is in core/social, because Feed and Search need it too.
 */
export const socialFeature: FeatureModule = {
  key: "social",
  locales,
  settingsLink: { labelKey: "social.settingsLink", icon: "person-circle", route: ROUTES.myPublicProfile },
  sync: () => syncSocial(),
  Overlay: SocialSheets,
};
