/**
 * The temples the devotee follows. Following is what unlocks a temple's live
 * darshan link, its feed posts, its ritual alerts and its list of pandits, so
 * several features read this; it lives here in core, beside the temple
 * catalogue, and no feature owns it.
 *
 * The list is kept on the phone and on the server. A tap takes effect at
 * once and is undone if the server refuses it.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API, ENDPOINTS, STORAGE_KEYS } from "@/config";
import { apiDelete, apiGet, apiPut, createStore, useStore } from "@/core/data";

const store = createStore<string[]>([]);
let loaded: Promise<void> | null = null;

const keep = (ids: string[]) => {
  store.set(ids);
  AsyncStorage.setItem(STORAGE_KEYS.follows, JSON.stringify(ids)).catch(() => {});
};

const load = () =>
  (loaded ??= AsyncStorage.getItem(STORAGE_KEYS.follows)
    .then((raw) => { if (raw) store.set(JSON.parse(raw) as string[]); })
    .catch(() => {}));

/** Subscribe a component to the followed temple ids. */
export const useFollowedTemples = () => useStore(store);
export const useIsFollowing = (templeId?: string) => useStore(store).includes(templeId ?? "");

/** For a feature's data layer: run `listener` whenever the follows change, e.g. to refetch what following unlocks. */
export const onFollowsChanged = (listener: () => void) => store.subscribe(listener);

/** Brings the list in line with the server. Called by the shell with the temple catalogue. */
export async function syncFollows(): Promise<void> {
  await load();
  if (!API.enabled) return;
  try {
    const { temple_ids } = await apiGet<{ temple_ids: string[] }>(ENDPOINTS.myFollows, { auth: true });
    if (temple_ids.join("|") !== store.get().join("|")) keep(temple_ids);
  } catch {
    // offline: the saved list stays
  }
}

/** Follows or unfollows a temple. Returns false if the server could not be told, in which case nothing changes. */
export async function setFollowing(templeId: string, following: boolean): Promise<boolean> {
  await load();
  const before = store.get();
  const next = following ? [...new Set([...before, templeId])] : before.filter((id) => id !== templeId);
  keep(next);
  if (!API.enabled) return true;
  try {
    const path = ENDPOINTS.follow(templeId);
    const { temple_ids } = following ? await apiPut<{ temple_ids: string[] }>(path, {}, { auth: true }) : await apiDelete<{ temple_ids: string[] }>(path, { auth: true });
    if (temple_ids.join("|") !== next.join("|")) keep(temple_ids);
    return true;
  } catch {
    keep(before);
    return false;
  }
}
