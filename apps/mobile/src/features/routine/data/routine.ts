import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";
import { ENDPOINTS, STORAGE_KEYS } from "@/config";
import { createMirror, createStore, useStore } from "@/core/data";
import { isoDate } from "@/core/format";

/** Days (YYYY-MM-DD) on which the devotee did their morning darshan. Kept on this phone and mirrored on the server. */
const store = createStore<string[]>([]);
let loaded = false;

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.routine);
    if (raw) store.set(JSON.parse(raw) as string[]);
  } catch {
    // unreadable storage: start fresh
  }
}

const save = (days: string[]) => {
  store.set(days);
  AsyncStorage.setItem(STORAGE_KEYS.routine, JSON.stringify(days)).catch(() => {});
};

/**
 * The server only ever adds days, so its answer is the union of what this
 * phone and any earlier install recorded: a streak survives a new phone.
 */
const mirror = createMirror({
  path: ENDPOINTS.myRoutine,
  hasLocal: () => store.get().length > 0,
  body: () => ({ days: store.get() }),
  receive(remote) {
    const days = (remote as { days?: unknown } | null)?.days;
    if (!Array.isArray(days)) return;
    const merged = [...new Set([...store.get(), ...days.filter((d): d is string => typeof d === "string")])].sort();
    if (merged.length !== store.get().length) save(merged);
  },
});

/** Called by the shell on start and on return to the app. */
export async function syncRoutine() {
  await load();
  await mirror.sync();
}

/** Consecutive days ending today (or yesterday, so a streak is not lost before today's darshan). */
function streak(days: string[], today: string): number {
  const done = new Set(days);
  const cursor = new Date();
  if (!done.has(today)) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  while (done.has(isoDate(cursor))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

export function useRoutine() {
  useEffect(() => { void load(); }, []);
  const days = useStore(store);
  const today = isoDate(new Date());
  return {
    doneToday: days.includes(today),
    streak: streak(days, today),
    markDone() {
      if (days.includes(today)) return;
      save([...days, today]);
      void mirror.push();
    },
  };
}
