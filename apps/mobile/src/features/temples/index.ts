import type { FeatureModule } from "@/core/feature";
import { locales } from "./locales";

export { TemplePageScreen } from "./TemplePageScreen";
export { TemplesScreen } from "./TemplesScreen";

/** Real temples: a directory to browse and follow, and each temple's own page. The data comes with the shared temple catalogue. */
export const templesFeature: FeatureModule = { key: "temples", locales };
