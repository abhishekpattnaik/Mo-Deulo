/**
 * The feature registry: the ONLY file (besides route files) that knows which
 * features exist. Features never import each other. To add a feature, create
 * its folder under src/features, add its switch to FEATURE_FLAGS in config,
 * and list its module here.
 */
import type { ComponentType, ReactNode } from "react";
import { DASHBOARD, isFeatureEnabled } from "@/config";
import type { FeatureModule, QuickAction, SegmentHost } from "@/core/feature";
import { registerFeatureLocales } from "@/core/i18n";
import type { LuckyColourSource } from "@/core/theme/ThemeProvider";
import { alertsFeature } from "@/features/alerts";
import { assistantFeature } from "@/features/assistant";
import { bookingFeature } from "@/features/booking";
import { darshanFeature } from "@/features/darshan";
import { exploreFeature } from "@/features/explore";
import { feedFeature } from "@/features/feed";
import { guidanceFeature } from "@/features/guidance";
import { libraryFeature } from "@/features/library";
import { panditFeature } from "@/features/pandit";
import { getPanjiLuckyColour, panjiFeature, usePanjiData } from "@/features/panji";
import { profileFeature } from "@/features/profile";
import { rashifalFeature } from "@/features/rashifal";
import { routineFeature } from "@/features/routine";
import { settingsFeature } from "@/features/settings";
import { socialFeature } from "@/features/social";
import { templeFeature } from "@/features/temple";
import { templesFeature } from "@/features/temples";
import { todayFeature } from "@/features/today";

const ALL: FeatureModule[] = [
  todayFeature, panjiFeature, darshanFeature, bookingFeature, templeFeature, settingsFeature,
  assistantFeature, profileFeature, rashifalFeature, guidanceFeature, libraryFeature, routineFeature, alertsFeature, feedFeature, templesFeature, panditFeature, socialFeature, exploreFeature,
];

/** Features switched on in config. Today is the home screen and is always on. */
export const features = ALL.filter((f) => f.key === "today" || isFeatureEnabled(f.key));

// Each feature's strings are registered under its own key, e.g. t("panji.title").
features.forEach((f) => registerFeatureLocales(f.key, f.locales));

export const quickActions: QuickAction[] = features.flatMap((f) => (f.quickAction ? [f.quickAction] : []));

const withCards = features.filter((f) => f.TodayWidget).sort((a, b) => (a.todayOrder ?? 0) - (b.todayOrder ?? 0));
const cards = (first: boolean) => withCards.filter((f) => ((f.todayOrder ?? 0) < DASHBOARD.firstBelow) === first).map((f) => f.TodayWidget as ComponentType);
/** The Dashboard's cards: the main ones (darshan, Panji, sevas, needs), then the rest below the shortcuts. */
export const dashboardFirst: ComponentType[] = cards(true);
export const dashboardMore: ComponentType[] = cards(false);

/** Providers of every enabled feature, to be nested once at the app root. */
export const featureProviders = features.flatMap((f) => (f.Provider ? [f.Provider] : [])) as ComponentType<{ children: ReactNode }>[];

/** The Panji feeds the Lucky Colour theme only while the Panji feature is on. */
export const luckyColourSource: LuckyColourSource | undefined =
  isFeatureEnabled("panji") ? getPanjiLuckyColour : undefined;

/** A value that changes when the Panji data changes, so the theme re-resolves the lucky colour. */
export const useLuckyColourVersion: () => unknown = isFeatureEnabled("panji") ? usePanjiData : () => null;

/** Refreshes every enabled feature's data from the server. One feature failing does not stop the others. */
export const syncFeatures = (context: { cityId: string }) =>
  Promise.allSettled(features.flatMap((f) => (f.sync ? [f.sync(context)] : [])));

/** Rows that features add to the Settings screen. */
export const settingsLinks = features.flatMap((f) => (f.settingsLink ? [f.settingsLink] : []));

/** Pages that features add inside a host screen: the pages of the Astrology tab, and My Bookings on Profile. */
export const segmentsFor = (host: SegmentHost) => features.flatMap((f) => f.segments ?? []).filter((s) => s.host === host);

/** Layers drawn above every screen, e.g. the assistant's floating button. A layer several features ask for is drawn once. */
export const overlays = [...new Set(features.flatMap((f) => (f.Overlay ? [f.Overlay] : [])))];

