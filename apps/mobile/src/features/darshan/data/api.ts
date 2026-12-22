/**
 * Darshan data access. Starts as bundled sample schedules and is replaced by
 * the server's (GET /v1/temples/:id/darshans) when one is configured.
 */
import { z } from "zod";
import { DarshanSchema, type Darshan } from "@modeula/shared-types";
import { ENDPOINTS } from "@/config";
import { getTemples, onFollowsChanged } from "@/core/catalog";
import { createStore, derive, syncDataset, useStore } from "@/core/data";
import { sampleDarshans } from "./darshans";

const store = createStore<Darshan[]>(sampleDarshans);

/** Subscribe a component to darshan data. */
export const useDarshanData = () => useStore(store);

const byTemple = derive(store, (list) => {
  const map = new Map<string, Darshan[]>();
  for (const d of list) {
    const group = map.get(d.temple_id);
    if (group) group.push(d); else map.set(d.temple_id, [d]);
  }
  return map;
});
const EMPTY: Darshan[] = [];

export const getDarshans = (templeId: string) => byTemple().get(templeId) ?? EMPTY;

/** The darshan to feature for a temple: the live one if there is one, else the first scheduled. */
export function getFeaturedDarshan(templeId: string): Darshan | undefined {
  const list = getDarshans(templeId);
  return list.find((d) => d.state === "live") ?? list[0];
}

/** Refreshes every temple's schedule from the server. */
export const syncDarshan = () =>
  syncDataset({
    name: "darshan",
    store,
    paths: getTemples().map((t) => ENDPOINTS.darshans(t.id)),
    schema: z.array(DarshanSchema),
    combine: (responses) => responses.flat(),
    // The video and its link are sent only for temples the devotee follows.
    auth: true,
  });

// Following a temple unlocks its video; unfollowing locks it again.
onFollowsChanged(() => void syncDarshan());
