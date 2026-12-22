import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";
import { LIBRARY, STORAGE_KEYS } from "@/config";
import { kathaLinks } from "@/core/contracts";
import { createStore, useStore } from "@/core/data";
import { works } from "./works";

/** Reading preferences and bookmarks. Kept on this phone, so bookmarked texts are readable offline. */
interface ReadingState { fontSizeIndex: number; bookmarks: string[] }
const store = createStore<ReadingState>({ fontSizeIndex: LIBRARY.defaultFontSizeIndex, bookmarks: [] });
let loaded = false;

function commit(next: ReadingState) {
  store.set(next);
  AsyncStorage.setItem(STORAGE_KEYS.library, JSON.stringify(next)).catch(() => {});
}

/** Loads saved state and tells Panji which observances have a Vrat Katha to read. */
export async function loadLibrary() {
  kathaLinks.set(Object.fromEntries(works.flatMap((w) => (w.kathaFor ? [[w.kathaFor, w.id]] : []))));
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.library);
    if (raw) store.set({ ...store.get(), ...(JSON.parse(raw) as Partial<ReadingState>) });
  } catch {
    // unreadable storage: defaults
  }
}

export function useReading() {
  useEffect(() => { void loadLibrary(); }, []);
  const state = useStore(store);
  const last = LIBRARY.fontSizes.length - 1;
  return {
    fontSize: LIBRARY.fontSizes[Math.min(state.fontSizeIndex, last)],
    canShrink: state.fontSizeIndex > 0,
    canGrow: state.fontSizeIndex < last,
    resize: (step: 1 | -1) => commit({ ...state, fontSizeIndex: Math.max(0, Math.min(last, state.fontSizeIndex + step)) }),
    bookmarks: state.bookmarks,
    toggleBookmark: (workId: string) =>
      commit({ ...state, bookmarks: state.bookmarks.includes(workId) ? state.bookmarks.filter((b) => b !== workId) : [...state.bookmarks, workId] }),
  };
}
