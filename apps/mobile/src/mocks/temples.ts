import type { City, Temple } from "@modeula/shared-types";

export const DEFAULT_CITY_ID = "bhubaneswar";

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
