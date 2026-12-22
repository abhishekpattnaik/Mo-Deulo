import { z } from "zod";
import { IdSchema, IsoDateTimeSchema } from "./common";
import { FeedPostSchema } from "./feed";

/**
 * A devotee's public page. These are the only fields one devotee ever sees of
 * another: nothing about birth, family, Kundli or bookings belongs here.
 */
export const PublicProfileSchema = z.object({
  id: IdSchema,
  display_name: z.string(),
  bio: z.string().optional(),
  city_id: IdSchema.optional(),
  avatar_url: z.string().optional(),
  follower_count: z.number().int().nonnegative(),
  following_count: z.number().int().nonnegative(),
  /** How many temples they follow (not which). */
  temple_count: z.number().int().nonnegative(),
  post_count: z.number().int().nonnegative(),
  /** Whether the viewer follows this devotee, and whether this is the viewer. */
  is_following: z.boolean(),
  is_me: z.boolean(),
});
export type PublicProfile = z.infer<typeof PublicProfileSchema>;

/** A post written by a devotee. */
export const DevoteePostSchema = z.object({
  type: z.literal("devotee"),
  id: IdSchema,
  body: z.string(),
  image_url: z.string().optional(),
  created_at: IsoDateTimeSchema,
  like_count: z.number().int().nonnegative(),
  liked: z.boolean(),
  /** True when the viewer wrote it, so they may delete it. */
  mine: z.boolean(),
  author: z.object({ id: IdSchema, display_name: z.string(), avatar_url: z.string().optional() }),
});
export type DevoteePost = z.infer<typeof DevoteePostSchema>;

/** A post from a temple or the platform, as it appears in the one feed. */
export const TempleFeedPostSchema = FeedPostSchema.extend({ type: z.literal("temple") });
export type TempleFeedPost = z.infer<typeof TempleFeedPostSchema>;

/** One entry of the feed: from a temple, or from a devotee. */
export const FeedItemSchema = z.discriminatedUnion("type", [TempleFeedPostSchema, DevoteePostSchema]);
export type FeedItem = z.infer<typeof FeedItemSchema>;
