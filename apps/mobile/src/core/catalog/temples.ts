/** Shared reference data: cities and temples. Sample data until Phase 2. */
import type { City, Temple } from "@modeula/shared-types";
import { DEFAULTS } from "@/config";

export const cities: City[] = [
  { id: "bhubaneswar", name: { en: "Bhubaneswar", or: "ଭୁବନେଶ୍ୱର", hi: "भुवनेश्वर" }, state: "Odisha" },
  { id: "cuttack", name: { en: "Cuttack", or: "କଟକ", hi: "कटक" }, state: "Odisha" },
];

export const temples: Temple[] = [
  {
    id: "lingaraj",
    city_id: "bhubaneswar",
    name: { en: "Lingaraj Temple", or: "ଲିଙ୍ଗରାଜ ମନ୍ଦିର", hi: "लिंगराज मंदिर" },
    deity: { en: "Lord Lingaraj", or: "ଭଗବାନ ଲିଙ୍ଗରାଜ", hi: "भगवान लिंगराज" },
    tagline: { en: "Bhubaneswar, Odisha", or: "ଭୁବନେଶ୍ୱର, ଓଡ଼ିଶା", hi: "भुवनेश्वर, ओडिशा" },
    image_key: "temple_rekha",
  },
  {
    id: "cuttack-chandi",
    city_id: "cuttack",
    name: { en: "Cuttack Chandi Temple", or: "କଟକ ଚଣ୍ଡୀ ମନ୍ଦିର", hi: "कटक चंडी मंदिर" },
    deity: { en: "Maa Cuttack Chandi", or: "ମା' କଟକ ଚଣ୍ଡୀ", hi: "माँ कटक चंडी" },
    tagline: { en: "Cuttack, Odisha", or: "କଟକ, ଓଡ଼ିଶା", hi: "कटक, ओडिशा" },
    image_key: "temple_pidha",
  },
];

// Lookup maps: O(1) access for lists that resolve a temple per row.
const templeMap = new Map(temples.map((t) => [t.id, t]));
const templeByCity = new Map(temples.map((t) => [t.city_id, t]));
const cityMap = new Map(cities.map((c) => [c.id, c]));

export const templeById = (id?: string) => (id ? templeMap.get(id) : undefined);
export const cityById = (id?: string) => (id ? cityMap.get(id) : undefined);
/** The temple shown for a city; falls back to the default city, then the first temple. */
export const templeForCity = (cityId: string | null) =>
  templeByCity.get(cityId ?? DEFAULTS.cityId) ?? templeByCity.get(DEFAULTS.cityId) ?? temples[0];
