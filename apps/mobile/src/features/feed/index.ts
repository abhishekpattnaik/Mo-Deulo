import type { FeatureModule } from "@/core/feature";
import { FeedSection } from "./components/FeedSection";
import { syncFeed } from "./data/feed";
import { locales } from "./locales";

export { FeedScreen } from "./FeedScreen";

/** One feed of posts from followed temples and followed devotees: the last section of Today, and its own screen with the box to post. */
export const feedFeature: FeatureModule = { key: "feed", locales, TodayWidget: FeedSection, todayOrder: 90, sync: syncFeed };
