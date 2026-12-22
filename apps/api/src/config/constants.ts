/** Behaviour constants that are not environment-specific. */
export const API = {
  prefix: "/v1",
  /** Largest request body accepted, in bytes. */
  bodyLimit: 1024 * 1024,
} as const;

export const BOOKING = {
  idPrefix: "MD-",
  /** How long a Redis slot lock is held while the database row is updated. */
  lockTtlMs: 5000,
  lockRetries: 5,
  lockRetryDelayMs: 120,
  /** How often the worker looks for expired holds. */
  expirySweepSeconds: 60,
} as const;

export const SAMPLE = {
  panjiDaysAhead: 30,
  slotDaysAhead: 7,
  slotTimes: [[6, 30], [10, 0], [18, 30]] as const,
  slotCapacity: 5,
  /** India Standard Time offset, used to build sample timestamps. */
  timeZoneOffsetMinutes: 330,
  /** Marks Panji rows calculated by the astrology engine (as opposed to licensed or sample rows). */
  calculatedPanjiSource: "calculated-v1",
} as const;

export const QUEUES = {
  maintenance: "maintenance",
  darshan: "darshan",
  notifications: "notifications",
} as const;

export const ASSISTANT = {
  /** Most seva or booking rows quoted in one answer. */
  maxRows: 5,
  maxQuestionLength: 500,
} as const;

export const LOCALES = ["or", "hi", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
