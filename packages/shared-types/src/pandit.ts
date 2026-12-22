import { z } from "zod";
import { IdSchema, LocalizedTextSchema } from "./common";

export const PanditSchema = z.object({
  id: IdSchema,
  name: LocalizedTextSchema,
  speciality: LocalizedTextSchema,
  years_experience: z.number().int().nonnegative(),
  languages: z.array(z.string()),
});
export type Pandit = z.infer<typeof PanditSchema>;
