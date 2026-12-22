/**
 * Feature switches. Turning one off removes its tab, its Today shortcut and
 * its Today card, without touching any other feature.
 */
export const FEATURE_FLAGS = {
  panji: true,
  darshan: true,
  booking: true,
  temple: true,
  settings: true,
  startupAnimation: true,
} as const;

export type FeatureKey = keyof typeof FEATURE_FLAGS;
export const isFeatureEnabled = (key: FeatureKey) => FEATURE_FLAGS[key];
