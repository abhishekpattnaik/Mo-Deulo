/**
 * Shared state of the social layer: the devotee's own public profile, who
 * they follow, their unread activity, and everything that can be done to a
 * post. Feed, Search and Profile are separate features and all need these, so
 * they live here in core and no feature imports another.
 *
 * Everything here needs the server; without one the functions do nothing.
 */
import { z } from "zod";
import {
  ActivitySchema, CommentSchema, FeedBarSchema, PersonSummarySchema, PostSchema, PublicProfileSchema, SearchResultSchema,
  type Activity, type Comment, type FeedBar, type PersonSummary, type Post, type PublicProfile, type SearchResult,
} from "@modeula/shared-types";
import { API, ENDPOINTS } from "@/config";
import { apiDelete, apiGet, apiPost, apiPut, createStore, dropNulls, useStore } from "@/core/data";
import { tap } from "@/core/haptics";

export interface PickedImage { content_type: string; data_base64: string; uri: string }

const myProfile = createStore<PublicProfile | null>(null);
const followingStore = createStore<string[]>([]);
const unreadStore = createStore(0);
/** Bumped whenever a post is written, deleted or reported, so lists that show posts fetch again. */
const postsVersion = createStore(0);
const bump = () => postsVersion.set(postsVersion.get() + 1);

export const useMyPublicProfile = () => useStore(myProfile);
export const useFollowingPeople = () => useStore(followingStore);
export const useIsFollowingPerson = (userId?: string) => useStore(followingStore).includes(userId ?? "");
export const usePostsVersion = () => useStore(postsVersion);
/** How many items of activity the devotee has not seen: the dot on the bell. */
export const useUnreadActivity = () => useStore(unreadStore);
/** For a feature's data layer: run `listener` when posts or peer follows change. */
export const onSocialChanged = (listener: () => void) => {
  const off = [postsVersion.subscribe(listener), followingStore.subscribe(listener)];
  return () => off.forEach((f) => f());
};

const auth = { auth: true } as const;
const readProfile = (raw: unknown) => {
  const parsed = PublicProfileSchema.safeParse(dropNulls((raw as { profile?: unknown } | null)?.profile));
  return parsed.success ? parsed.data : null;
};
/** Reads a list from the server, leaving out anything that does not match its schema. */
function readList<T>(schema: z.ZodType<T>, raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => { const parsed = schema.safeParse(dropNulls(item)); return parsed.success ? [parsed.data] : []; });
}
const readPost = (raw: unknown): Post => PostSchema.parse(dropNulls(raw));

// ---- The devotee's own profile, follows and activity ----

/** Brings the devotee's public profile, follows and unread count in line with the server. */
export async function syncSocial(): Promise<void> {
  if (!API.enabled) return;
  try {
    const [profile, following, activity] = await Promise.all([
      apiGet<unknown>(ENDPOINTS.mySocial, auth),
      apiGet<{ user_ids: string[] }>(ENDPOINTS.myFollowing, auth),
      apiGet<{ unread?: number }>(ENDPOINTS.myActivity, auth),
    ]);
    myProfile.set(readProfile(profile));
    if (following.user_ids.join("|") !== followingStore.get().join("|")) followingStore.set(following.user_ids);
    unreadStore.set(activity.unread ?? 0);
  } catch {
    // offline: what is shown stays
  }
}

export async function saveMyPublicProfile(input: { display_name: string; username: string; bio?: string; city_id?: string }) {
  myProfile.set(readProfile(await apiPut<unknown>(ENDPOINTS.mySocial, input, auth)));
  bump(); // the name on the devotee's own posts may have changed
}
export async function setMyAvatar(image: PickedImage | null) {
  const raw = image
    ? await apiPut<unknown>(ENDPOINTS.myAvatar, { content_type: image.content_type, data_base64: image.data_base64 }, { ...auth, timeoutMs: API.uploadTimeoutMs })
    : await apiDelete<unknown>(ENDPOINTS.myAvatar, auth);
  myProfile.set(readProfile(raw));
  bump();
}
export async function deleteMyPublicProfile() {
  await apiDelete<unknown>(ENDPOINTS.mySocial, auth);
  myProfile.set(null);
  followingStore.set([]);
  bump();
}

/** Follows or unfollows a devotee. The change shows at once and is undone if the server refuses. Returns false if it failed. */
export async function setFollowingPerson(userId: string, following: boolean): Promise<boolean> {
  const before = followingStore.get();
  followingStore.set(following ? [...new Set([...before, userId])] : before.filter((id) => id !== userId));
  tap();
  try {
    const path = ENDPOINTS.followPerson(userId);
    const { user_ids } = following ? await apiPut<{ user_ids: string[] }>(path, {}, auth) : await apiDelete<{ user_ids: string[] }>(path, auth);
    followingStore.set(user_ids);
    return true;
  } catch {
    followingStore.set(before);
    return false;
  }
}

export async function fetchActivity(): Promise<Activity> {
  const activity = ActivitySchema.parse(dropNulls(await apiGet<unknown>(ENDPOINTS.myActivity, auth)));
  unreadStore.set(activity.unread);
  return activity;
}
/** Called when the devotee opens their activity: the dot goes at once. */
export async function markActivityRead(): Promise<void> {
  unreadStore.set(0);
  await apiPost<unknown>(ENDPOINTS.myActivityRead, undefined, auth).catch(() => {});
}

// ---- Posts: one copy of each post's counts, shared by every place the post is shown ----

type Counts = Pick<Post, "liked" | "like_count" | "bookmarked" | "comment_count">;
/** What the devotee has changed since a list was fetched: a like in the feed shows in Search and on a profile too. */
const overrides = createStore<Record<string, Partial<Counts>>>({});
const override = (postId: string, patch: Partial<Counts>) => overrides.set({ ...overrides.get(), [postId]: { ...overrides.get()[postId], ...patch } });

/** A post as it now stands, with the devotee's own recent likes, saves and comments applied. */
export function usePost(post: Post): Post {
  const changed = useStore(overrides)[post.id];
  return changed ? { ...post, ...changed } : post;
}
const current = (post: Post): Post => ({ ...post, ...overrides.get()[post.id] });
const keep = (now: Post) => override(now.id, { liked: now.liked, like_count: now.like_count, bookmarked: now.bookmarked, comment_count: now.comment_count });

/**
 * Likes or unlikes. The heart and the count change at once; the server's
 * answer replaces them, and if it refuses they go back. Returns false if it failed.
 */
export async function setLiked(post: Post, liked: boolean): Promise<boolean> {
  const before = current(post);
  if (before.liked === liked) return true;
  override(post.id, { liked, like_count: Math.max(0, before.like_count + (liked ? 1 : -1)) });
  tap();
  try {
    keep(readPost(liked ? await apiPut<unknown>(ENDPOINTS.postLike(post.id), {}, auth) : await apiDelete<unknown>(ENDPOINTS.postLike(post.id), auth)));
    return true;
  } catch {
    override(post.id, { liked: before.liked, like_count: before.like_count });
    return false;
  }
}

/** Saves or unsaves, the same way. */
export async function setBookmarked(post: Post, saved: boolean): Promise<boolean> {
  const before = current(post);
  override(post.id, { bookmarked: saved });
  tap();
  try {
    keep(readPost(saved ? await apiPut<unknown>(ENDPOINTS.postBookmark(post.id), {}, auth) : await apiDelete<unknown>(ENDPOINTS.postBookmark(post.id), auth)));
    savedVersion.set(savedVersion.get() + 1);
    return true;
  } catch {
    override(post.id, { bookmarked: before.bookmarked });
    return false;
  }
}
const savedVersion = createStore(0);
/** Changes whenever the devotee saves or unsaves a post, so the Saved list fetches again. */
export const useSavedVersion = () => useStore(savedVersion);

export interface NewPost { body: string; images: PickedImage[]; category?: string; temple_id?: string }
export async function createPost(input: NewPost): Promise<Post> {
  const post = readPost(await apiPost<unknown>(ENDPOINTS.posts, {
    body: input.body,
    images: input.images.map((i) => ({ content_type: i.content_type, data_base64: i.data_base64 })),
    ...(input.category ? { category: input.category } : {}),
    ...(input.temple_id ? { temple_id: input.temple_id } : {}),
  }, { ...auth, timeoutMs: API.uploadTimeoutMs }));
  bump();
  return post;
}
export async function deletePost(postId: string) {
  await apiDelete<unknown>(ENDPOINTS.post(postId), auth);
  bump();
}
export async function reportPost(postId: string) {
  await apiPost<unknown>(ENDPOINTS.postReport(postId), {}, auth);
  bump(); // a post reported often enough is hidden
}

export const fetchPost = async (postId: string) => readPost(await apiGet<unknown>(ENDPOINTS.post(postId), auth));
export const fetchComments = async (postId: string): Promise<Comment[]> => readList(CommentSchema, await apiGet<unknown>(ENDPOINTS.postComments(postId), auth));
export async function addComment(post: Post, body: string): Promise<Comment> {
  const comment = CommentSchema.parse(dropNulls(await apiPost<unknown>(ENDPOINTS.postComments(post.id), { body }, auth)));
  override(post.id, { comment_count: current(post).comment_count + 1 });
  return comment;
}
export async function deleteComment(post: Post, commentId: string) {
  await apiDelete<unknown>(ENDPOINTS.comment(commentId), auth);
  override(post.id, { comment_count: Math.max(0, current(post).comment_count - 1) });
}
export const fetchLikers = async (postId: string): Promise<PersonSummary[]> => readList(PersonSummarySchema, await apiGet<unknown>(ENDPOINTS.postLikes(postId), auth));

// ---- Lists of posts and people ----

const posts = async (path: string): Promise<Post[]> => readList(PostSchema, await apiGet<unknown>(path, auth));
export const fetchExplore = (category: string | null, cityId: string) => posts(ENDPOINTS.explore(category, cityId));
export const fetchSaved = () => posts(ENDPOINTS.mySaved);
export const fetchTemplePosts = (templeId: string) => posts(ENDPOINTS.templePosts(templeId));
export const fetchTagPosts = (tag: string) => posts(ENDPOINTS.tagPosts(tag));
export const fetchFeedBar = async (): Promise<FeedBar> => FeedBarSchema.parse(dropNulls(await apiGet<unknown>(ENDPOINTS.feedBar, auth)));
export async function fetchSearch(text: string): Promise<SearchResult> {
  const raw = (await apiGet<Record<string, unknown>>(ENDPOINTS.search(text), auth)) ?? {};
  // Each part is read on its own, so one odd row never empties the whole result.
  return {
    accounts: readList(PublicProfileSchema, raw.accounts),
    temples: readList(SearchResultSchema.shape.temples.element, raw.temples),
    tags: readList(SearchResultSchema.shape.tags.element, raw.tags),
    posts: readList(PostSchema, raw.posts),
  };
}
export const findPeople = async (search: string): Promise<PublicProfile[]> => readList(PublicProfileSchema, await apiGet<unknown>(ENDPOINTS.people(search), auth));

export interface PersonPage { profile: PublicProfile; posts: Post[] }
export async function fetchPerson(userId: string): Promise<PersonPage> {
  const raw = await apiGet<{ profile?: unknown; posts?: unknown }>(ENDPOINTS.person(userId), auth);
  return { profile: PublicProfileSchema.parse(dropNulls(raw.profile)), posts: readList(PostSchema, raw.posts) };
}
export const fetchConnections = async (userId: string, which: "followers" | "following"): Promise<PublicProfile[]> =>
  readList(PublicProfileSchema, await apiGet<unknown>(which === "followers" ? ENDPOINTS.personFollowers(userId) : ENDPOINTS.personFollowing(userId), auth));

// ---- What is open above the screen: one sheet at a time ----

export type OpenSheet =
  | { kind: "comments"; post: Post }
  | { kind: "likers"; post: Post }
  | { kind: "menu"; post: Post }
  | { kind: "activity" }
  | { kind: "people"; userId: string; which: "followers" | "following" };
const sheet = createStore<OpenSheet | null>(null);
export const useOpenSheet = () => useStore(sheet);
export const openSheet = (next: OpenSheet) => sheet.set(next);
export const closeSheet = () => sheet.set(null);

// ---- The list of posts being looked through, opened from a grid ----

export interface Viewing { title: string; posts: Post[]; index: number }
const viewing = createStore<Viewing | null>(null);
export const useViewing = () => useStore(viewing);
/** Sets what the post viewer shows. The caller then navigates to ROUTES.posts. */
export const setViewing = (next: Viewing) => viewing.set(next);
