/** Darshan data access. Mirrors GET /v1/temples/:id/darshans. */
import type { Darshan } from "@modeula/shared-types";
import { darshans } from "./darshans";

const byTemple = new Map<string, Darshan[]>();
for (const d of darshans) {
  const list = byTemple.get(d.temple_id);
  if (list) list.push(d); else byTemple.set(d.temple_id, [d]);
}
const EMPTY: Darshan[] = [];

export const getDarshans = (templeId: string) => byTemple.get(templeId) ?? EMPTY;

/** The darshan to feature for a temple: the live one if there is one, else the first scheduled. */
export function getFeaturedDarshan(templeId: string): Darshan | undefined {
  const list = getDarshans(templeId);
  return list.find((d) => d.state === "live") ?? list[0];
}
