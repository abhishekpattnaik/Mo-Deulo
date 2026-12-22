import { z } from "zod";
import { IdSchema, IsoDateTimeSchema, LocalizedTextSchema } from "./common";

/** All 5 states from the YouTube Darshan state machine (docs/01 §4). */
export const DarshanStateSchema = z.enum([
  "upcoming",
  "awaiting_broadcast",
  "live",
  "replay",
  "unavailable",
]);
export type DarshanState = z.infer<typeof DarshanStateSchema>;

export const DarshanSchema = z.object({
  id: IdSchema,
  temple_id: IdSchema,
  title: LocalizedTextSchema,
  state: DarshanStateSchema,
  scheduled_at: IsoDateTimeSchema.optional(),
  youtube_video_id: z.string().optional(),
  fallback_url: z.string().url().optional(), // used for IFrame errors 100/101/150/153
  /** True when the video and its link were withheld because the devotee does not follow the temple. */
  locked: z.boolean().optional(),
});
export type Darshan = z.infer<typeof DarshanSchema>;
