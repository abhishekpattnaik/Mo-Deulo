import { ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { loadLibrary } from "./data/reading";
import { locales } from "./locales";

export { LibraryScreen } from "./LibraryScreen";
export { ReaderScreen } from "./ReaderScreen";

export const libraryFeature: FeatureModule = {
  key: "library",
  locales,
  quickAction: { labelKey: "library.shortTitle", icon: "library", gradient: "feature_library", route: ROUTES.library },
  // Publishes which observances have a Vrat Katha, for Panji's "Read Vrat Katha" links.
  sync: () => loadLibrary(),
};
