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
} as const;
