export const TEMPLE_CANVAS = {
  aspectRatio: 4 / 5,
  maxItems: 12,
  minScale: 0.5,
  maxScale: 2.5,
  /** Each tap on Smaller / Bigger changes size by this factor. */
  resizeStep: 1.2,
  /** Elements are drawn in a square box of this size, centred on the origin. */
  elementSize: 100,
  /** New items are offset slightly so they do not stack exactly. */
  staggerStep: 14,
  staggerCycle: 5,
  /** Where a new item lands, as a fraction of canvas height. */
  spawnY: 0.55,
  trayIconSize: 48,
  trayIconScale: 0.44,
} as const;
