import type { FeatureModule } from "@/core/feature";
import { SocialSheets } from "@/core/social";
import { locales } from "./locales";

export { SearchScreen } from "./SearchScreen";

/**
 * The Search tab: Explore's grid of posts ranked for the devotee, and search
 * over temples, pandits, devotees and hashtags. The ranking is done by the
 * server; this feature only asks and shows.
 */
export const exploreFeature: FeatureModule = { key: "explore", locales, Overlay: SocialSheets };
