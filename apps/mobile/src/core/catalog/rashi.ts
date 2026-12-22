/** The twelve Vedic signs, in order. Display names are in the shared locale files under `rashi.<key>`. */
export const RASHI_KEYS = [
  "mesha", "vrishabha", "mithuna", "karka", "simha", "kanya",
  "tula", "vrishchika", "dhanu", "makara", "kumbha", "meena",
] as const;
export type RashiKey = (typeof RASHI_KEYS)[number];
export const isRashiKey = (value: unknown): value is RashiKey => (RASHI_KEYS as readonly unknown[]).includes(value);
