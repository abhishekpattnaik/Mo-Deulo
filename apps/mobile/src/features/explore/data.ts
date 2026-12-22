/** The searches the devotee made lately, kept on the phone only. */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { EXPLORE, STORAGE_KEYS } from "@/config";
import { createStore, useStore } from "@/core/data";

const store = createStore<string[]>([]);
let loaded: Promise<void> | null = null;
const load = () => (loaded ??= AsyncStorage.getItem(STORAGE_KEYS.searches).then((raw) => { if (raw) store.set(JSON.parse(raw) as string[]); }).catch(() => {}));
const keep = (list: string[]) => { store.set(list); AsyncStorage.setItem(STORAGE_KEYS.searches, JSON.stringify(list)).catch(() => {}); };

export function useRecentSearches() {
  void load();
  return useStore(store);
}
/** Puts a search at the top of the list, once. */
export async function rememberSearch(text: string) {
  const query = text.trim();
  if (!query) return;
  await load();
  keep([query, ...store.get().filter((q) => q.toLowerCase() !== query.toLowerCase())].slice(0, EXPLORE.recentSearches));
}
export const forgetSearch = (text: string) => keep(store.get().filter((q) => q !== text));
export const clearSearches = () => keep([]);
