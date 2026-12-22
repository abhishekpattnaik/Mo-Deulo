/**
 * The feature registry: the ONLY file (besides route files) that knows which
 * features exist. Features never import each other. To add a feature, create
 * its folder under src/features, add its switch to FEATURE_FLAGS in config,
 * and list its module here.
 */
import type { ComponentType, ReactNode } from "react";
import { isFeatureEnabled } from "@/config";
import type { FeatureModule, QuickAction } from "@/core/feature";
import { registerFeatureLocales } from "@/core/i18n";
import type { LuckyColourSource } from "@/core/theme/ThemeProvider";
import { bookingFeature } from "@/features/booking";
import { darshanFeature } from "@/features/darshan";
import { getPanjiLuckyColour, panjiFeature, usePanjiData } from "@/features/panji";
import { settingsFeature } from "@/features/settings";
import { templeFeature } from "@/features/temple";
import { todayFeature } from "@/features/today";

const ALL: FeatureModule[] = [todayFeature, panjiFeature, darshanFeature, bookingFeature, templeFeature, settingsFeature];

/** Features switched on in config. Today is the home screen and is always on. */
export const features = ALL.filter((f) => f.key === "today" || isFeatureEnabled(f.key));

// Each feature's strings are registered under its own key, e.g. t("panji.title").
features.forEach((f) => registerFeatureLocales(f.key, f.locales));

export const quickActions: QuickAction[] = features.flatMap((f) => (f.quickAction ? [f.quickAction] : []));

export const todayWidgets: ComponentType[] = features
  .filter((f) => f.TodayWidget)
  .sort((a, b) => (a.todayOrder ?? 0) - (b.todayOrder ?? 0))
  .map((f) => f.TodayWidget as ComponentType);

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

