import type { FeatureModule } from "@/core/feature";
import { SocialSheets } from "@/core/social";
import { syncFeed } from "./data/feed";
import { locales } from "./locales";

export { ComposeScreen } from "./ComposeScreen";
export { FeedScreen } from "./FeedScreen";
export { PostViewerScreen } from "./PostViewerScreen";

/**
 * The Feed tab: posts from followed temples and devotees with the bar of
 * circles above them, the screen to write a post, and the full-screen list a
 * grid opens. The sheets a post opens (comments, likes, its menu) are drawn
 * by the shared layer named as this feature's overlay.
 */
export const feedFeature: FeatureModule = { key: "feed", locales, sync: syncFeed, Overlay: SocialSheets };
