/**
 * Shared reference data: cities and temples. The bundled lists below are the
 * starting point and the offline fallback; `syncCatalog` replaces them with
 * the server's when one is configured.
 */
import { z } from "zod";
import { CitySchema, TempleSchema, type City, type Temple } from "@modeula/shared-types";
import { DEFAULTS, ENDPOINTS } from "@/config";
import { createStore, derive, syncDataset, useStore } from "@/core/data";
import { syncFollows } from "./follows";

export const sampleCities: City[] = [
  { id: "bhubaneswar", name: { en: "Bhubaneswar", or: "ଭୁବନେଶ୍ୱର", hi: "भुवनेश्वर" }, state: "Odisha" },
  { id: "cuttack", name: { en: "Cuttack", or: "କଟକ", hi: "कटक" }, state: "Odisha" },
];

const sampleTemples: Temple[] = [
  {
    id: "lingaraj",
    city_id: "bhubaneswar",
    name: { en: "Lingaraj Temple", or: "ଲିଙ୍ଗରାଜ ମନ୍ଦିର", hi: "लिंगराज मंदिर" },
    deity: { en: "Lord Lingaraj", or: "ଭଗବାନ ଲିଙ୍ଗରାଜ", hi: "भगवान लिंगराज" },
    tagline: { en: "Bhubaneswar, Odisha", or: "ଭୁବନେଶ୍ୱର, ଓଡ଼ିଶା", hi: "भुवनेश्वर, ओडिशा" },
    image_key: "temple_rekha",
    lat: 20.2382, lng: 85.8338, is_flagship: true,
  },
  {
    id: "cuttack-chandi",
    city_id: "cuttack",
    name: { en: "Cuttack Chandi Temple", or: "କଟକ ଚଣ୍ଡୀ ମନ୍ଦିର", hi: "कटक चंडी मंदिर" },
    deity: { en: "Maa Cuttack Chandi", or: "ମା' କଟକ ଚଣ୍ଡୀ", hi: "माँ कटक चंडी" },
    tagline: { en: "Cuttack, Odisha", or: "କଟକ, ଓଡ଼ିଶା", hi: "कटक, ओडिशा" },
    image_key: "temple_pidha",
    lat: 20.4686, lng: 85.8792, is_flagship: true,
  },
];

const citiesStore = createStore(sampleCities);
const templesStore = createStore(sampleTemples);

/** Subscribe a component to the lists; it re-renders when server data arrives. */
export const useCities = () => useStore(citiesStore);
export const useTemples = () => useStore(templesStore);

// Lookup maps, rebuilt only when the lists change.
const index = derive(templesStore, (list) => ({
  byId: new Map(list.map((t) => [t.id, t])),
  byCity: new Map(list.map((t) => [t.city_id, t])),
}));
const cityIndex = derive(citiesStore, (list) => new Map(list.map((c) => [c.id, c])));

export const getTemples = () => templesStore.get();
export const templeById = (id?: string) => (id ? index().byId.get(id) : undefined);
export const cityById = (id?: string) => (id ? cityIndex().get(id) : undefined);
/** The temple shown for a city; falls back to the default city, then the first temple. */
export const templeForCity = (cityId: string | null): Temple =>
  index().byCity.get(cityId ?? DEFAULTS.cityId) ?? index().byCity.get(DEFAULTS.cityId) ?? templesStore.get()[0];

/** Refreshes cities, temples and the devotee's follows from the server (bundled or saved data stays if it cannot be reached). */
export const syncCatalog = () =>
  Promise.all([
    syncFollows(),
    syncDataset({ name: "cities", store: citiesStore, paths: [ENDPOINTS.cities], schema: z.array(CitySchema).min(1) }),
    syncDataset({ name: "temples", store: templesStore, paths: [ENDPOINTS.temples], schema: z.array(TempleSchema).min(1) }),
  ]);
