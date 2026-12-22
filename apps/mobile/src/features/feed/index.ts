import type { FeatureModule } from "@/core/feature";
import { FeedSection } from "./components/FeedSection";
import { syncFeed } from "./data/feed";
import { locales } from "./locales";

/** Posts from temple trusts and the platform, shown as the last section of Today. */
export const feedFeature: FeatureModule = { key: "feed", locales, TodayWidget: FeedSection, todayOrder: 90, sync: syncFeed };
