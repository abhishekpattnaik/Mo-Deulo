/**
 * Shared state of the devotee social layer: the devotee's own public profile,
 * who they follow, and the actions on posts. The feed and the social screens
 * are separate features and both need these, so they live here in core and
 * neither feature imports the other.
 *
 * Everything here needs the server; without one the functions do nothing.
 */
import * as ImagePicker from "expo-image-picker";
import { DevoteePostSchema, PublicProfileSchema, type DevoteePost, type PublicProfile } from "@modeula/shared-types";
import { API, ENDPOINTS, SOCIAL } from "@/config";
import { apiDelete, apiGet, apiPost, apiPut, createStore, dropNulls, useStore } from "@/core/data";

export interface PickedImage { content_type: string; data_base64: string; uri: string }

const myProfile = createStore<PublicProfile | null>(null);
const followingStore = createStore<string[]>([]);
/** Bumped whenever a post is written, deleted, liked or reported, so lists that show posts fetch again. */
const postsVersion = createStore(0);
const bump = () => postsVersion.set(postsVersion.get() + 1);

export const useMyPublicProfile = () => useStore(myProfile);
export const useFollowingPeople = () => useStore(followingStore);
export const useIsFollowingPerson = (userId?: string) => useStore(followingStore).includes(userId ?? "");
export const usePostsVersion = () => useStore(postsVersion);
/** For a feature's data layer: run `listener` when posts or peer follows change. */
export const onSocialChanged = (listener: () => void) => {
  const off = [postsVersion.subscribe(listener), followingStore.subscribe(listener)];
  return () => off.forEach((f) => f());
};

const readProfile = (raw: unknown) => {
  const parsed = PublicProfileSchema.safeParse(dropNulls((raw as { profile?: unknown } | null)?.profile));
  return parsed.success ? parsed.data : null;
};

/** Brings the devotee's public profile and follows in line with the server. */
export async function syncSocial(): Promise<void> {
  if (!API.enabled) return;
  try {
    const [profile, following] = await Promise.all([
      apiGet<unknown>(ENDPOINTS.mySocial, { auth: true }),
      apiGet<{ user_ids: string[] }>(ENDPOINTS.myFollowing, { auth: true }),
    ]);
    myProfile.set(readProfile(profile));
    if (following.user_ids.join("|") !== followingStore.get().join("|")) followingStore.set(following.user_ids);
  } catch {
    // offline: what is shown stays
  }
}

export async function saveMyPublicProfile(input: { display_name: string; bio?: string; city_id?: string }) {
  myProfile.set(readProfile(await apiPut<unknown>(ENDPOINTS.mySocial, input, { auth: true })));
  bump(); // the name on the devotee's own posts may have changed
}
export async function setMyAvatar(image: PickedImage | null) {
  const raw = image
    ? await apiPut<unknown>(ENDPOINTS.myAvatar, { content_type: image.content_type, data_base64: image.data_base64 }, { auth: true })
    : await apiDelete<unknown>(ENDPOINTS.myAvatar, { auth: true });
  myProfile.set(readProfile(raw));
  bump();
}
export async function deleteMyPublicProfile() {
  await apiDelete<unknown>(ENDPOINTS.mySocial, { auth: true });
  myProfile.set(null);
  followingStore.set([]);
  bump();
}

/** Follows or unfollows a devotee. The change shows at once and is undone if the server refuses. Returns false if it failed. */
export async function setFollowingPerson(userId: string, following: boolean): Promise<boolean> {
  const before = followingStore.get();
  followingStore.set(following ? [...new Set([...before, userId])] : before.filter((id) => id !== userId));
  try {
    const path = ENDPOINTS.followPerson(userId);
    const { user_ids } = following ? await apiPut<{ user_ids: string[] }>(path, {}, { auth: true }) : await apiDelete<{ user_ids: string[] }>(path, { auth: true });
    followingStore.set(user_ids);
    return true;
  } catch {
    followingStore.set(before);
    return false;
  }
}

const readPost = (raw: unknown): DevoteePost => DevoteePostSchema.parse(dropNulls(raw));

export async function createPost(body: string, image?: PickedImage | null): Promise<DevoteePost> {
  const post = readPost(await apiPost<unknown>(ENDPOINTS.posts, { body, ...(image ? { image: { content_type: image.content_type, data_base64: image.data_base64 } } : {}) }, { auth: true }));
  bump();
  return post;
}
export async function deletePost(postId: string) {
  await apiDelete<unknown>(ENDPOINTS.post(postId), { auth: true });
  bump();
}
/** Likes or unlikes, and returns the post as it now stands. */
export const likePost = async (postId: string, liked: boolean): Promise<DevoteePost> =>
  readPost(liked ? await apiPut<unknown>(ENDPOINTS.postLike(postId), {}, { auth: true }) : await apiDelete<unknown>(ENDPOINTS.postLike(postId), { auth: true }));
export async function reportPost(postId: string) {
  await apiPost<unknown>(ENDPOINTS.postReport(postId), {}, { auth: true });
  bump(); // a post reported often enough is hidden
}

/** Lets the devotee choose a photo from their library. Null if they cancel or refuse access. */
export async function pickImage(square = false): Promise<PickedImage | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"], base64: true, quality: SOCIAL.imageQuality, allowsEditing: square, ...(square ? { aspect: [1, 1] as [number, number] } : {}),
  });
  const asset = result.canceled ? null : result.assets[0];
  return asset?.base64 ? { content_type: "image/jpeg", data_base64: asset.base64, uri: asset.uri } : null;
}
