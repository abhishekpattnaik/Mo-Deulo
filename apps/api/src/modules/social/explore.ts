/**
 * Search and Explore: finding posts, devotees, temples and hashtags.
 *
 * Explore ranks posts for one devotee with a plain weighted score, worked out
 * here from data already in the database. No outside service is involved.
 * The weights are in EXPLORE (config/constants.ts):
 *
 *   relevance   the post is from or tagged with a temple they follow; its
 *               author or temple is in their city; it is in a category, or
 *               shares hashtags, with posts they liked or saved; its author
 *               is someone they follow
 *   engagement  log2(1 + likes + 2 x comments)
 *   freshness   highest when new, halving every EXPLORE.halfLifeHours
 */
import { EXPLORE, SOCIAL } from "../../config/constants.js";
import { query } from "../../core/db.js";
import { listTemples } from "../temples/service.js";
import { readPosts, type Post } from "./posts.js";
import { findPeople } from "./service.js";

/** What is known about a devotee's tastes, from what they follow and what they liked or saved. */
export interface Taste { temples: Set<string>; authors: Set<string>; categories: Set<string>; hashtags: Set<string>; cityId?: string }

export async function tasteOf(userId: string, cityId?: string): Promise<Taste> {
  const [temples, authors, liked] = await Promise.all([
    query<{ temple_id: string }>("select temple_id from temple_follows where user_id = $1", [userId]),
    query<{ followee_id: string }>("select followee_id from user_follows where follower_id = $1", [userId]),
    // Categories and hashtags of posts of either kind the devotee liked or saved.
    query<{ category: string | null; hashtags: string[] }>(
      `with mine as (select post_id from post_likes where user_id = $1 union select post_id from post_bookmarks where user_id = $1)
       select p.category, p.hashtags from user_posts p join mine on mine.post_id = p.id
       union all
       select case f.kind when 'darshan' then 'darshan' when 'festival' then 'festivals' when 'shloka' then 'shlokas' else null end, f.hashtags
       from feed_posts f join mine on mine.post_id = f.id`, [userId]),
  ]);
  return {
    temples: new Set(temples.rows.map((r) => r.temple_id)),
    authors: new Set(authors.rows.map((r) => r.followee_id)),
    categories: new Set(liked.rows.flatMap((r) => (r.category ? [r.category] : []))),
    hashtags: new Set(liked.rows.flatMap((r) => r.hashtags)),
    cityId,
  };
}

/** The score of one post for one devotee. Pure: the same inputs always give the same number. */
export function score(post: Pick<Post, "temple_id" | "author" | "author_city" | "category" | "hashtags" | "like_count" | "comment_count" | "at">, taste: Taste, now: number = Date.now()): number {
  const w = EXPLORE.weights;
  const shared = post.hashtags.filter((tag) => taste.hashtags.has(tag)).length;
  const relevance =
    (post.temple_id && taste.temples.has(post.temple_id) ? w.followedTemple : 0)
    + (taste.cityId && post.author_city === taste.cityId ? w.sameCity : 0)
    + (post.category && taste.categories.has(post.category) ? w.likedCategory : 0)
    + Math.min(shared, 3) * w.sharedHashtag
    + (post.author.kind === "devotee" && taste.authors.has(post.author.id) ? w.followedAuthor : 0);
  const engagement = Math.log2(1 + post.like_count + 2 * post.comment_count) * EXPLORE.engagementWeight;
  const ageHours = Math.max(0, now - new Date(post.at).getTime()) / 3_600_000;
  const freshness = EXPLORE.recencyWeight * 0.5 ** (ageHours / EXPLORE.halfLifeHours);
  return relevance + engagement + freshness;
}

export const rank = (posts: Post[], taste: Taste, now?: number) =>
  posts.map((post) => ({ post, value: score(post, taste, now) })).sort((a, b) => b.value - a.value).map((x) => x.post);

/** Posts for the Explore grid: recent posts the devotee may see, optionally in one category, ranked for them. */
export async function explore(userId: string, options: { category?: string; cityId?: string } = {}) {
  const candidates = await readPosts(userId, "$2::text is null or x.category = $2", [options.category ?? null], EXPLORE.candidates);
  return rank(candidates, await tasteOf(userId, options.cityId)).slice(0, EXPLORE.pageSize);
}

/** Hashtags that start with the search, most used first. */
const findTags = async (search: string) =>
  (await query<{ tag: string; count: number }>(
    `select tag, count(*)::int as count from (
       select unnest(hashtags) as tag from user_posts where removed_at is null
       union all select unnest(hashtags) from feed_posts) tags
     where tag like $1 || '%' group by tag order by count desc, tag limit ${SOCIAL.pageSize}`, [search])).rows;

/**
 * Search: devotees by name or username, temples by name, hashtags by prefix,
 * and posts whose text or hashtags match. `top` is the best few of each.
 */
export async function search(userId: string, text: string) {
  const term = text.trim().toLowerCase().replace(/^[#@]/, "");
  if (!term) return { accounts: [], temples: [], tags: [], posts: [] };
  const [accounts, temples, tags, posts] = await Promise.all([
    findPeople(userId, term),
    listTemples().then((all) => all.filter((t) => Object.values((t as unknown as { name: Record<string, string> }).name).join(" ").toLowerCase().includes(term))),
    findTags(term),
    readPosts(userId, "$2 = any(x.hashtags) or x.caption ->> 'en' ilike '%' || $2 || '%' or x.title ->> 'en' ilike '%' || $2 || '%'", [term], SOCIAL.pageSize),
  ]);
  return { accounts, temples, tags, posts };
}

/** Every post that carries a hashtag, newest first. */
export const postsWithTag = (userId: string, tag: string) => readPosts(userId, "$2 = any(x.hashtags)", [tag.toLowerCase().replace(/^#/, "")], SOCIAL.listSize);
