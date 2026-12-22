import { z } from "zod";
import { DarshanSchema } from "./darshan";
import { PanjiEntrySchema } from "./panji";
import { TempleSchema } from "./temple";

/** Shape of GET /v1/today?city_id=… (mocked in Phase 1, real in Phase 2). */
export const TodayResponseSchema = z.object({
  date: z.string(),
  temple: TempleSchema,
  panji: PanjiEntrySchema,
  darshan: DarshanSchema.nullable(),
  featured_seva_ids: z.array(z.string()),
});
export type TodayResponse = z.infer<typeof TodayResponseSchema>;
