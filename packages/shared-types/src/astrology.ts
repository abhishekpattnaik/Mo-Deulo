import { z } from "zod";
import { IsoDateSchema, IsoDateTimeSchema, LocalizedTextSchema } from "./common";

export const GuideQualitySchema = z.enum(["good", "mixed", "avoid"]);
export type GuideQuality = z.infer<typeof GuideQualitySchema>;

const span = { start: IsoDateTimeSchema, end: IsoDateTimeSchema };

/** The day's guidance for a city, as calculated by the server (POST /v1/astrology/day). */
export const DayGuideSchema = z.object({
  date: IsoDateSchema,
  /** 0 = Sunday. */
  weekday: z.number().int().min(0).max(6),
  lord: z.string(),
  /** The day's traditional observance for its graha. Draft content until a pandit has reviewed it. */
  remedy: z.object({
    graha: LocalizedTextSchema, deity: LocalizedTextSchema, observance: LocalizedTextSchema,
    charity: LocalizedTextSchema, mantra: LocalizedTextSchema, needs_review: z.boolean(),
  }),
  sunrise: IsoDateTimeSchema,
  sunset: IsoDateTimeSchema,
  moon: z.object({ rashi: z.string(), nakshatra: LocalizedTextSchema }),
  /** Named windows of the day: Brahma Muhurta, Abhijit, Rahu Kaal, Yamaganda, Gulika. */
  windows: z.array(z.object({ key: z.string(), name: LocalizedTextSchema, quality: GuideQualitySchema, ...span })),
  /** Eight Choghadiya of the day followed by eight of the night. */
  choghadiya: z.array(z.object({ key: z.string(), name: LocalizedTextSchema, quality: GuideQualitySchema, night: z.boolean(), ...span })),
  /** Favourable slots and what each suits, with Rahu Kaal and Yamaganda removed. */
  best: z.array(z.object({ purpose: z.string(), suits: LocalizedTextSchema, choghadiya: z.string(), name: LocalizedTextSchema, night: z.boolean(), ...span })),
  /** How the day sits with the person's own rashi and nakshatra, when those were sent. */
  personal: z.object({
    chandra_bala: z.object({ house: z.number().int(), quality: GuideQualitySchema }).nullable(),
    tara_bala: z.object({ tara: z.string(), quality: GuideQualitySchema }).nullable(),
  }),
});
export type DayGuide = z.infer<typeof DayGuideSchema>;
