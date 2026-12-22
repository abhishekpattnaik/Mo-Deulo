/**
 * Panji data access. Function names mirror the Phase 2 REST endpoints, so
 * moving to fetch() changes only this file.
 */
import type { PanjiEntry } from "@modeula/shared-types";
import type { Weekday } from "@modeula/ui-tokens";
import { isoDate } from "@/core/format";
import { panjiEntries } from "./panji";

// Indexed once: "cityId|date" -> entry, and cityId -> entries in date order.
const byKey = new Map(panjiEntries.map((p) => [`${p.city_id}|${p.date}`, p]));
const byCity = new Map<string, PanjiEntry[]>();
for (const p of panjiEntries) {
  const list = byCity.get(p.city_id);
  if (list) list.push(p); else byCity.set(p.city_id, [p]);
}
const EMPTY: PanjiEntry[] = [];

export const getPanjiEntry = (date: Date, cityId: string) => byKey.get(`${cityId}|${isoDate(date)}`);

/** Mirrors GET /v1/panji?city_id=…&from=today */
export const getPanjiRange = (cityId: string) => byCity.get(cityId) ?? EMPTY;

/** The Panji's colour for a day, if it names one. Handed to the theme by the app shell. */
export const getPanjiLuckyColour = (date: Date, cityId: string): Weekday | undefined =>
  getPanjiEntry(date, cityId)?.lucky_colour;
