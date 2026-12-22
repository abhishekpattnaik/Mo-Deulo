import { z } from "zod";

export const LocaleSchema = z.enum(["or", "hi", "en"]);
export type Locale = z.infer<typeof LocaleSchema>;

/** Content that exists in all three languages (en required as fallback). */
export const LocalizedTextSchema = z.object({
  en: z.string(),
  or: z.string().optional(),
  hi: z.string().optional(),
});
export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const IdSchema = z.string().min(1);
export const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/); // YYYY-MM-DD
export const IsoDateTimeSchema = z.string().datetime({ offset: true });
export const PaiseSchema = z.number().int().nonnegative(); // money in paise, never floats

export const WeekdaySchema = z.enum([
  "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday",
]);

/** Every mock payload carries this so the UI can badge it (decision #6). */
export const MockMetaSchema = z.object({
  is_mock: z.literal(true),
  note: z.string().optional(),
});
