import { z } from "zod";
import { IdSchema, LocalizedTextSchema } from "./common";

export const CitySchema = z.object({
  id: IdSchema,
  name: LocalizedTextSchema,
  state: z.string(),
});
export type City = z.infer<typeof CitySchema>;

export const TempleSchema = z.object({
  id: IdSchema, // temple_id: tenancy key for RLS (Phase 2)
  city_id: IdSchema,
  name: LocalizedTextSchema,
  deity: LocalizedTextSchema,
  tagline: LocalizedTextSchema,
  image_key: z.string(), // maps to a bundled vector placeholder in Phase 1
  /** Coordinates, used to find the devotee's nearest temple. */
  lat: z.number().optional(),
  lng: z.number().optional(),
  is_flagship: z.boolean().optional(),
});
export type Temple = z.infer<typeof TempleSchema>;
