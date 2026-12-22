import { z } from "zod";
import { IdSchema, IsoDateSchema, IsoDateTimeSchema, LocalizedTextSchema } from "./common";
import { DarshanStateSchema } from "./darshan";

export const FeedKindSchema = z.enum(["announcement", "festival", "shloka", "darshan"]);
export type FeedKind = z.infer<typeof FeedKindSchema>;

/** A post in the Today feed, written by a temple trust or a platform admin. */
export const FeedPostSchema = z.object({
  id: IdSchema,
  /** The temple the post is from. Absent for a post from the platform. */
  temple_id: IdSchema.optional(),
  kind: FeedKindSchema,
  title: LocalizedTextSchema,
  body: LocalizedTextSchema,
  /** A shloka's original verse and where it is from. */
  verse: z.string().optional(),
  source: z.string().optional(),
  /** The day a festival reminder is about. */
  event_date: IsoDateSchema.optional(),
  /** The state of the darshan a highlight points at, when it points at one. */
  darshan_state: DarshanStateSchema.optional(),
  publish_at: IsoDateTimeSchema,
  is_mock: z.boolean(),
});
export type FeedPost = z.infer<typeof FeedPostSchema>;
