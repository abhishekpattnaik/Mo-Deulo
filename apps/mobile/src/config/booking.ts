export const BOOKING = {
  /** A reserved slot is held this long while the devotee pays. */
  holdMs: 10 * 60 * 1000,
  /** How long the sample checkout pretends to wait for the payment webhook. */
  mockPaymentMs: 1500,
  /** Days of slots offered, starting tomorrow. */
  slotDaysAhead: 7,
  /** Daily slot start times as [hour, minute]. */
  slotTimes: [[6, 30], [10, 0], [18, 30]] as const,
  slotCapacity: 5,
  idPrefix: "MD-",
  /** Sample bookings carry this prefix and are never written to storage. */
  sampleIdPrefix: "MD-SAMPLE",
  /** Sample reschedule moves a missed ritual this many days ahead. */
  mockRescheduleDays: 3,
  countdownTickMs: 1000,
} as const;
