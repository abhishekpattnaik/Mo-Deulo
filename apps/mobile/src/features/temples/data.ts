/**
 * What following a temple unlocks on its page: whether it is live now, and
 * its available pandits. Both are fetched for a follower only; the server
 * refuses them to anyone else.
 */
import { z } from "zod";
import { DarshanSchema, PanditProfileSchema, type Darshan, type PanditProfile } from "@modeula/shared-types";
import { API, ENDPOINTS } from "@/config";
import { apiGet, dropNulls } from "@/core/data";

export interface Unlocked { live: Darshan | null; pandits: PanditProfile[] }
export const NOTHING: Unlocked = { live: null, pandits: [] };

export async function fetchUnlocked(templeId: string): Promise<Unlocked> {
  if (!API.enabled) return NOTHING;
  const [darshans, pandits] = await Promise.all([
    apiGet<unknown>(ENDPOINTS.darshans(templeId), { auth: true }).then((raw) => z.array(DarshanSchema).safeParse(dropNulls(raw))),
    apiGet<unknown>(ENDPOINTS.templePandits(templeId), { auth: true }).then((raw) => z.array(PanditProfileSchema).safeParse(dropNulls(raw))),
  ]);
  return {
    live: darshans.success ? darshans.data.find((d) => d.state === "live") ?? null : null,
    pandits: pandits.success ? pandits.data : [],
  };
}
