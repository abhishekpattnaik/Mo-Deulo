/**
 * Mock data access layer. Function names/shapes mirror the Phase 2 REST
 * endpoints (e.g. GET /v1/today), so swapping to fetch() touches only this file.
 */
import { TodayResponseSchema, type Darshan, type PanjiEntry, type TodayResponse } from "@modeula/shared-types";
import { darshans } from "./darshan";
import { isoDate, panjiEntries } from "./panji";
import { temples } from "./temples";

export function getPanjiEntry(date: Date, cityId: string): PanjiEntry | undefined {
  const key = isoDate(date);
  return panjiEntries.find((p) => p.date === key && p.city_id === cityId);
}

/** Mirrors GET /v1/panji?city_id=…&from=today&days=30 */
export function getPanjiRange(cityId: string): PanjiEntry[] {
  return panjiEntries.filter((p) => p.city_id === cityId);
}

/** Mirrors GET /v1/temples/:id/darshans */
export function getDarshans(templeId: string): Darshan[] {
  return darshans.filter((d) => d.temple_id === templeId);
}

export function getToday(cityId: string): TodayResponse {
  const now = new Date();
  const temple = temples.find((t) => t.city_id === cityId) ?? temples[0];
  const panji = getPanjiEntry(now, temple.city_id);
  if (!panji) throw new Error(`No mock Panji entry for ${isoDate(now)} / ${temple.city_id}`);
  const forTemple = darshans.filter((d) => d.temple_id === temple.id);
  const darshan = forTemple.find((d) => d.state === "live") ?? forTemple[0] ?? null;
  // Validate mocks against the shared contract so drift is caught in Phase 1.
  return TodayResponseSchema.parse({
    date: isoDate(now), temple, panji, darshan, featured_seva_ids: [],
  });
}
