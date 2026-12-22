/** Settings for the Phase 1B features. */

export const PROFILE = {
  /** Most family members that can be kept in the sankalp vault. */
  maxFamilyMembers: 6,
  /** Location accuracy asked of the device: coarse is enough to find a temple. */
  nameMaxLength: 80,
} as const;

export const RASHIFAL = {
  periods: ["daily", "weekly", "monthly", "yearly"] as const,
  /** Highest score a bar can show. */
  maxScore: 100,
  scoreBarHeight: 8,
} as const;

export const GUIDANCE = {
  /** A ritual is suggested this many days before the day it is linked to. */
  surfaceDaysBefore: 7,
  /** Most sevas shown under one life need. */
  maxSevasPerNeed: 3,
} as const;

export const ASSISTANT = {
  maxQuestionLength: 500,
  /** Screens where the floating button is hidden so it never covers payment or the 3D view. */
  hiddenOnRoutes: ["/book/checkout", "/book/confirmation", "/temple"] as const,
  buttonSize: 56,
  /** How far above the bottom edge the button sits, clear of the tab bar. */
  buttonBottomOffset: 96,
  sheetHeightFraction: 0.72,
  sheetOpenMs: 260,
  /** How long the sample voice animation plays before the "coming later" note. */
  voiceDemoMs: 1800,
  waveformBars: 5,
} as const;

export const LIBRARY = {
  fontSizes: [15, 18, 21, 25] as const,
  defaultFontSizeIndex: 1,
  lineHeightFactor: 1.7,
} as const;

export const ROUTINE = {
  /** The card is offered from this hour until noon, local time. */
  morningStartsAtHour: 4,
  morningEndsAtHour: 12,
} as const;

export const ALERTS = {
  leadMinuteOptions: [5, 10, 15] as const,
  defaultLeadMinutes: 10,
  maxFollowedTemples: 3,
  /** Quiet hours offered as one switch: no alerts between these local hours. */
  quietStartHour: 22,
  quietEndHour: 6,
} as const;
