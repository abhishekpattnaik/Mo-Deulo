import { z } from "zod";
import { IdSchema, IsoDateTimeSchema, LocalizedTextSchema } from "./common";

export const RitualTypeSchema = z.enum(["aarti", "live_chant"]);
export type RitualType = z.infer<typeof RitualTypeSchema>;

/** An alert planned for the devotee and not yet sent. */
export const UpcomingAlertSchema = z.object({
  id: IdSchema,
  temple_id: IdSchema,
  ritual_type: RitualTypeSchema,
  title: LocalizedTextSchema,
  /** When the ritual starts. */
  starts_at: IsoDateTimeSchema,
  /** When the alert is due: the start minus the devotee's lead time. */
  send_at: IsoDateTimeSchema,
  /** True when the ritual time is a sample, not the temple's own schedule. */
  is_mock: z.boolean(),
  /** The alert as it will read, in the devotee's saved language. */
  text: z.object({ title: z.string(), body: z.string() }).optional(),
});
export type UpcomingAlert = z.infer<typeof UpcomingAlertSchema>;
