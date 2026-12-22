import { z } from "zod";
import { IdSchema, IsoDateSchema, LocalizedTextSchema, MockMetaSchema, WeekdaySchema } from "./common";

export const FestivalSchema = z.object({
  id: IdSchema,
  name: LocalizedTextSchema,
});

export const PanjiEntrySchema = z.object({
  date: IsoDateSchema,
  city_id: IdSchema,
  tithi: LocalizedTextSchema,
  paksha: LocalizedTextSchema,
  nakshatra: LocalizedTextSchema,
  yoga: LocalizedTextSchema,
  /** Key into the 7 Lucky Colour palettes (e.g. "friday"); optional per entry. */
  lucky_colour: WeekdaySchema.optional(),
  sunrise: z.string(), // "06:02" local
  sunset: z.string(),
  festivals: z.array(FestivalSchema).default([]),
  source_id: IdSchema,
  mock: MockMetaSchema.optional(),
});
export type PanjiEntry = z.infer<typeof PanjiEntrySchema>;
