import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { MANDIR, STORAGE_KEYS } from "@/config";
import { parseLayout, shelfOf, type MandirLayout, type PlacedItem } from "../data/items";
import { deletePhoto } from "../data/photos";

const LIMITS = { min: MANDIR.minShelves, max: MANDIR.maxShelves, fallback: MANDIR.defaultShelves, slots: MANDIR.slotsPerShelf };
const EMPTY: MandirLayout = { shelves: MANDIR.defaultShelves, slots: {} };

/** The devotee's mandir: shelves, what sits on them, and which place is selected. Saved on the device. */
export function useMandir() {
  const [layout, setLayout] = useState<MandirLayout>(EMPTY);
  const [selected, setSelected] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEYS.mandir);
        if (raw) setLayout(parseLayout(JSON.parse(raw), LIMITS));
      } catch {
        // unreadable storage: start with an empty mandir
      }
      setLoaded(true);
    })();
  }, []);

  const commit = useCallback((next: MandirLayout) => {
    setLayout(next);
    AsyncStorage.setItem(STORAGE_KEYS.mandir, JSON.stringify(next)).catch(() => {});
  }, []);

  /** Puts an item in a place, replacing whatever was there. */
  const place = useCallback((id: string, item: PlacedItem) => {
    const current = layoutRef.current;
    const previous = current.slots[id];
    if (previous?.photoUri && previous.photoUri !== item.photoUri) deletePhoto(previous.photoUri);
    commit({ ...current, slots: { ...current.slots, [id]: item } });
  }, [commit]);

  const clear = useCallback((id: string) => {
    const current = layoutRef.current;
    if (!current.slots[id]) return;
    deletePhoto(current.slots[id].photoUri);
    const slots = { ...current.slots };
    delete slots[id];
    commit({ ...current, slots });
  }, [commit]);

  /** Adds or removes the top shelf. Items on a removed shelf go with it. */
  const setShelves = useCallback((count: number) => {
    const current = layoutRef.current;
    const shelves = Math.min(MANDIR.maxShelves, Math.max(MANDIR.minShelves, count));
    if (shelves === current.shelves) return;
    const slots: Record<string, PlacedItem> = {};
    for (const [id, item] of Object.entries(current.slots)) {
      if (shelfOf(id) < shelves) slots[id] = item;
      else deletePhoto(item.photoUri);
    }
    setSelected((s) => (s !== null && shelfOf(s) >= shelves ? null : s));
    commit({ shelves, slots });
  }, [commit]);

  return { layout, loaded, selected, select: setSelected, place, clear, setShelves };
}
