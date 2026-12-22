/** Shared animation settings. Animations change transform and opacity only. */
export const MOTION = {
  spring: { damping: 22, stiffness: 260 },
  pressSpring: { damping: 20, stiffness: 400 },
  /** How much a pressed control shrinks and dims. */
  pressScale: 0.03,
  pressDim: 0.15,
  enterMs: 250,
  /** Delay between cards animating in on a screen. */
  enterStaggerMs: 60,
  /** A bottom sheet rising and settling. */
  sheetSpring: { damping: 26, stiffness: 240 },
  sheetCloseMs: 200,
  /** The heart that bursts on a double tap, and a like button's bounce. */
  burstSpring: { damping: 9, stiffness: 220 },
  /** One sweep of the shine across a loading placeholder. */
  shimmerMs: 1200,
} as const;
