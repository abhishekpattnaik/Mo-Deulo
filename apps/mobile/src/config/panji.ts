export const PANJI = {
  /** Days shown in the date strip, starting today. */
  daysAhead: 30,
  /** Date strip cell size in points. */
  cellWidth: 56,
  cellHeight: 68,
  /** A swipe changes day once it passes either threshold. */
  swipeDistance: 60,
  swipeVelocity: 600,
  /** Horizontal travel before the swipe gesture takes over from scrolling. */
  swipeActivateX: 15,
  swipeFailY: 12,
  /** How far the day card slides, as a fraction of screen width. */
  slideFraction: 0.35,
  slideOutMs: 120,
  /** Resistance when swiping past the first or last day. */
  edgeResistance: 0.2,
} as const;
