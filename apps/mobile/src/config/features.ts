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
  assistant: true,
  profile: true,
  rashifal: true,
  guidance: true,
  library: true,
  routine: true,
  alerts: true,
  feed: true,
  temples: true,
  pandit: true,
  social: true,
  explore: true,
  startupAnimation: true,
} as const;

export type FeatureKey = keyof typeof FEATURE_FLAGS;
export const isFeatureEnabled = (key: FeatureKey) => FEATURE_FLAGS[key];
