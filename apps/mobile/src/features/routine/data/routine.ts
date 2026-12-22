import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";
import { STORAGE_KEYS } from "@/config";
import { createStore, useStore } from "@/core/data";
import { isoDate } from "@/core/format";

/** Days (YYYY-MM-DD) on which the devotee did their morning darshan. Kept on this phone. */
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
      const next = [...days, today];
      store.set(next);
      AsyncStorage.setItem(STORAGE_KEYS.routine, JSON.stringify(next)).catch(() => {});
    },
  };
}
