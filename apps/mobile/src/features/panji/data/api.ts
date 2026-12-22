/**
 * Panji data access. Screens read through these functions; the data behind
 * them starts as bundled sample entries and is replaced by the server's
 * (GET /v1/panji) when one is configured.
 */
import { z } from "zod";
import { PanjiEntrySchema, type PanjiEntry } from "@modeula/shared-types";
import type { Weekday } from "@modeula/ui-tokens";
import { ENDPOINTS } from "@/config";
import { observanceKey, observances } from "@/core/contracts";
import { createStore, derive, syncDataset, useStore } from "@/core/data";
import { isoDate } from "@/core/format";
import { samplePanjiEntries } from "./panji";

const store = createStore<PanjiEntry[]>(samplePanjiEntries);

// Coming festival days are published through a contract, so features that
// suggest rituals for them never import this one.
const publishObservances = () =>
  observances.set(store.get().flatMap((p) => p.festivals.map((f) => ({ key: observanceKey(f.id), city_id: p.city_id, date: p.date, name: f.name }))));
publishObservances();
store.subscribe(publishObservances);

/** Subscribe a component to Panji data; the returned list changes identity when new data arrives. */
export const usePanjiData = () => useStore(store);

// Indexed once per dataset: "cityId|date" -> entry, and cityId -> entries in date order.
const index = derive(store, (entries) => {
  const byKey = new Map(entries.map((p) => [`${p.city_id}|${p.date}`, p]));
  const byCity = new Map<string, PanjiEntry[]>();
  for (const p of entries) {
    const list = byCity.get(p.city_id);
    if (list) list.push(p); else byCity.set(p.city_id, [p]);
  }
  return { byKey, byCity };
});
const EMPTY: PanjiEntry[] = [];

export const getPanjiEntry = (date: Date, cityId: string) => index().byKey.get(`${cityId}|${isoDate(date)}`);

export const getPanjiRange = (cityId: string) => index().byCity.get(cityId) ?? EMPTY;

/** The Panji's colour for a day, if it names one. Handed to the theme by the app shell. */
export const getPanjiLuckyColour = (date: Date, cityId: string): Weekday | undefined =>
  getPanjiEntry(date, cityId)?.lucky_colour;

/** Refreshes one city's entries from the server, keeping other cities' entries as they are. */
export const syncPanji = (cityId: string) =>
  syncDataset({
    name: "panji",
    store,
    paths: [ENDPOINTS.panji(cityId)],
    schema: z.array(PanjiEntrySchema).min(1),
    combine: ([fresh], current) => [...current.filter((p) => p.city_id !== cityId), ...(fresh as PanjiEntry[])],
  });
