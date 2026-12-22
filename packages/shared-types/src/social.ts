import { z } from "zod";
import { IdSchema, IsoDateSchema, IsoDateTimeSchema, LocalizedTextSchema } from "./common";
import { DarshanStateSchema } from "./darshan";
import { FeedKindSchema } from "./feed";
import { TempleSchema } from "./temple";

/**
 * A devotee's public page. These are the only fields one devotee ever sees of
 * another: nothing about birth, family, Kundli or bookings belongs here.
 */
export const PublicProfileSchema = z.object({
  id: IdSchema,
  display_name: z.string(),
  /** Unique, lower case: shown as @username. */
  username: z.string(),
  bio: z.string().optional(),
  city_id: IdSchema.optional(),
  avatar_url: z.string().optional(),
  /** A pandit whose identity has been checked. */
  verified: z.boolean(),
  /** A sample account, labelled as such in the app. */
  is_mock: z.boolean(),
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

/** A devotee as shown in a list: who liked a post, who follows someone. */
export const PersonSummarySchema = z.object({
  id: IdSchema,
  display_name: z.string(),
  username: z.string().optional(),
  avatar_url: z.string().optional(),
  verified: z.boolean().optional(),
  is_following: z.boolean().optional(),
  is_me: z.boolean().optional(),
});
export type PersonSummary = z.infer<typeof PersonSummarySchema>;

export const PostCategorySchema = z.enum(["darshan", "festivals", "prasad", "shlokas", "devotion"]);
export type PostCategory = z.infer<typeof PostCategorySchema>;

/** Who a post is from: a devotee, a temple, or the platform itself. */
export const PostAuthorSchema = z.object({
  kind: z.enum(["devotee", "temple", "platform"]),
  id: IdSchema,
  name: LocalizedTextSchema,
  display_name: z.string(),
  username: z.string().optional(),
  avatar_url: z.string().optional(),
  /** Temples, the platform and checked pandits carry the badge. */
  verified: z.boolean(),
  city_id: IdSchema.optional(),
});

/**
 * A post, from a devotee or from a temple, in one shape. The first block is
 * common to both; the last holds what only a temple's post carries.
 */
export const PostSchema = z.object({
  type: z.enum(["devotee", "temple"]),
  id: IdSchema,
  at: IsoDateTimeSchema,
  author: PostAuthorSchema,
  caption: LocalizedTextSchema,
  /** Up to five pictures, in order. Empty for a text post. */
  images: z.array(z.string()),
  category: PostCategorySchema.optional(),
  hashtags: z.array(z.string()),
  like_count: z.number().int().nonnegative(),
  comment_count: z.number().int().nonnegative(),
  liked: z.boolean(),
  bookmarked: z.boolean(),
  /** True when the viewer wrote it, so they may delete it. */
  mine: z.boolean(),
  top_comment: z.object({ author_name: z.string(), body: z.string() }).optional(),
  /** The temple a devotee tagged, or the temple the post is from. */
  temple_id: IdSchema.optional(),
  temple_name: LocalizedTextSchema.optional(),
  is_mock: z.boolean(),

  kind: FeedKindSchema.optional(),
  title: LocalizedTextSchema.optional(),
  /** A shloka's original verse and where it is from. */
  verse: z.string().optional(),
  source: z.string().optional(),
  /** The day a festival reminder is about. */
  event_date: IsoDateSchema.optional(),
  darshan_id: IdSchema.optional(),
  darshan_state: DarshanStateSchema.optional(),
});
export type Post = z.infer<typeof PostSchema>;
/** One entry of the feed. */
export const FeedItemSchema = PostSchema;
export type FeedItem = Post;

export const CommentSchema = z.object({
  id: IdSchema,
  body: z.string(),
  created_at: IsoDateTimeSchema,
  mine: z.boolean(),
  author: PersonSummarySchema,
});
export type Comment = z.infer<typeof CommentSchema>;

export const ActivityKindSchema = z.enum(["like", "comment", "follow", "temple_live", "pandit_approved", "pandit_rejected"]);
/** Something that happened that concerns the devotee. */
export const ActivityItemSchema = z.object({
  id: IdSchema,
  kind: ActivityKindSchema,
  post_id: IdSchema.optional(),
  temple_id: IdSchema.optional(),
  temple_name: LocalizedTextSchema.optional(),
  created_at: IsoDateTimeSchema,
  unread: z.boolean(),
  actor: PersonSummarySchema.optional(),
});
export type ActivityItem = z.infer<typeof ActivityItemSchema>;
export const ActivitySchema = z.object({ unread: z.number().int().nonnegative(), items: z.array(ActivityItemSchema) });
export type Activity = z.infer<typeof ActivitySchema>;

/** The bar at the top of the feed: followed temples (live ones first) and devotees who posted lately. */
export const FeedBarSchema = z.object({
  temples: z.array(z.object({ id: IdSchema, name: LocalizedTextSchema, image_url: z.string().optional(), live: z.boolean() })),
  people: z.array(PersonSummarySchema),
});
export type FeedBar = z.infer<typeof FeedBarSchema>;

export const SearchResultSchema = z.object({
  accounts: z.array(PublicProfileSchema),
  temples: z.array(TempleSchema),
  tags: z.array(z.object({ tag: z.string(), count: z.number().int().nonnegative() })),
  posts: z.array(PostSchema),
});
export type SearchResult = z.infer<typeof SearchResultSchema>;
