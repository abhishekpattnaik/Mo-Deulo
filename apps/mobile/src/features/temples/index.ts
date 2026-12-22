import type { FeatureModule } from "@/core/feature";
import { locales } from "./locales";

export { TemplePageScreen } from "./TemplePageScreen";

/** A real temple's own page, opened from the temple card on Today. The data comes with the shared temple catalogue. */
export const templesFeature: FeatureModule = { key: "temples", locales };
