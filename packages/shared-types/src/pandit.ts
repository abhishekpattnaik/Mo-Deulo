import { z } from "zod";
import { IdSchema, LocalizedTextSchema } from "./common";

export const PanditSchema = z.object({
  id: IdSchema,
  name: LocalizedTextSchema,
  speciality: LocalizedTextSchema,
  years_experience: z.number().int().nonnegative(),
  languages: z.array(z.string()),
});
export type Pandit = z.infer<typeof PanditSchema>;

export const KycStatusSchema = z.enum(["pending", "verified", "rejected"]);

/** A pandit's public profile, as a temple's followers see it. */
export const PanditProfileSchema = PanditSchema.extend({
  bio: LocalizedTextSchema.optional(),
  /** Identity check. Every pandit is marked verified until a real check exists. */
  kyc_status: KycStatusSchema,
});
export type PanditProfile = z.infer<typeof PanditProfileSchema>;

/** A pandit's request to be listed at a temple, decided by that temple's trust. */
export const PanditRequestSchema = z.object({
  id: IdSchema,
  temple_id: IdSchema,
  status: z.enum(["pending", "approved", "rejected"]),
});
export type PanditRequest = z.infer<typeof PanditRequestSchema>;
