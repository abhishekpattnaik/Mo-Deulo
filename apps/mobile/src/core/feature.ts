import type { Ionicons } from "@expo/vector-icons";
import type { ComponentType, ReactNode } from "react";
import type { Locale } from "@modeula/shared-types";
import type { GradientName } from "@modeula/ui-tokens";
import type { FeatureKey } from "@/config";

export type IconName = ComponentProps<typeof Ionicons>["name"];
type ComponentProps<T> = T extends ComponentType<infer P> ? P : never;

/** Screens that show other features' pages behind a switch at the top. */
export type SegmentHost = "astrology" | "profile";

/**
 * A page one feature adds inside another's screen: a pill in the Astrology
 * tab, or an icon tab on Profile (which shows `icon`).
 */
export interface Segment { host: SegmentHost; key: string; labelKey: string; Component: ComponentType; icon?: IconName; iconActive?: IconName }

/** A coloured shortcut tile on the Today screen. */
export interface QuickAction {
  labelKey: string;
  icon: IconName;
  gradient: GradientName;
  /** One of ROUTES in config. */
  route: string;
}

/**
 * What a feature exposes to the app shell. Features never import each other;
 * the registry collects these modules and the shell composes them.
 */
export interface FeatureModule {
  /** Also the top-level key of this feature's translations, e.g. t("panji.title"). */
  key: Exclude<FeatureKey, "startupAnimation"> | "today";
  locales: Record<Locale, Record<string, unknown>>;
  /** State the feature needs above navigation. */
  Provider?: ComponentType<{ children: ReactNode }>;
  quickAction?: QuickAction;
  /** A card this feature contributes to the Today screen. */
  TodayWidget?: ComponentType;
  /** Lower numbers appear first on the Dashboard. Those below DASHBOARD.firstBelow come before the shortcuts. */
  todayOrder?: number;
  /** A row in Settings that opens one of this feature's screens. */
  settingsLink?: { labelKey: string; icon: IconName; route: string };
  /** Extra tabs shown inside another screen, e.g. Rashifal inside Panji. */
  segments?: Segment[];
  /** A layer drawn above every screen, e.g. the assistant's floating button. */
  Overlay?: ComponentType;
  /** Refreshes this feature's data from the server. Called by the shell on start, on city change and on return to the app. */
  sync?: (context: { cityId: string }) => Promise<unknown>;
}
