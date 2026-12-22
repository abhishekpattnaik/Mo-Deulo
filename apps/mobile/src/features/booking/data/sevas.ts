/**
 * Seva catalogue, slots, pandits and muhurats. The bundled lists are sample
 * data (prices and timings are placeholders): they are the starting point and
 * the offline fallback, replaced by the server's when one is configured.
 */
import { useEffect, useState } from "react";
import { z } from "zod";
import {
  MuhuratSchema, PanditSchema, SevaOfferingSchema, SevaSlotSchema,
  type LocalizedText, type Muhurat, type Pandit, type SevaOffering, type SevaSlot,
} from "@modeula/shared-types";
import { API, BOOKING, ENDPOINTS } from "@/config";
import { sevaSummaries } from "@/core/contracts";
import { apiGet, createStore, derive, dropNulls, syncDataset, useStore } from "@/core/data";

const L = (en: string, or: string, hi: string): LocalizedText => ({ en, or, hi });

const sampleSevas: SevaOffering[] = [
  { id: "lingaraj-rudrabhishek", temple_id: "lingaraj", kind: "seva", price_paise: 50100,
    name: L("Rudrabhishek", "ରୁଦ୍ରାଭିଷେକ", "रुद्राभिषेक"),
    description: L("Abhishek of the Lord with sankalp in your name.", "ଆପଣଙ୍କ ନାମରେ ସଂକଳ୍ପ ସହ ପ୍ରଭୁଙ୍କ ଅଭିଷେକ।", "आपके नाम के संकल्प के साथ प्रभु का अभिषेक।") },
  { id: "lingaraj-archana", temple_id: "lingaraj", kind: "seva", price_paise: 10100,
    name: L("Archana", "ଅର୍ଚ୍ଚନା", "अर्चना"),
    description: L("Offering of flowers and bilva leaves in your name.", "ଆପଣଙ୍କ ନାମରେ ଫୁଲ ଓ ବେଲପତ୍ର ଅର୍ପଣ।", "आपके नाम से फूल और बेलपत्र का अर्पण।") },
  { id: "lingaraj-deepa", temple_id: "lingaraj", kind: "seva", price_paise: 5100,
    name: L("Deepa Dana", "ଦୀପ ଦାନ", "दीप दान"),
    description: L("A lamp lit at the temple on your behalf.", "ଆପଣଙ୍କ ପକ୍ଷରୁ ମନ୍ଦିରରେ ଦୀପ ପ୍ରଜ୍ୱଳନ।", "आपकी ओर से मंदिर में दीप प्रज्वलन।") },
  { id: "chandi-path", temple_id: "cuttack-chandi", kind: "seva", price_paise: 70100,
    name: L("Chandi Path", "ଚଣ୍ଡୀ ପାଠ", "चंडी पाठ"),
    description: L("Recitation of the Chandi Path with sankalp in your name.", "ଆପଣଙ୍କ ନାମରେ ସଂକଳ୍ପ ସହ ଚଣ୍ଡୀ ପାଠ।", "आपके नाम के संकल्प के साथ चंडी पाठ।") },
  { id: "chandi-kumkum", temple_id: "cuttack-chandi", kind: "seva", price_paise: 15100,
    name: L("Kumkum Archana", "କୁଙ୍କୁମ ଅର୍ଚ୍ଚନା", "कुमकुम अर्चना"),
    description: L("Kumkum offering to the Goddess in your name.", "ଆପଣଙ୍କ ନାମରେ ମା'ଙ୍କୁ କୁଙ୍କୁମ ଅର୍ପଣ।", "आपके नाम से माँ को कुमकुम अर्पण।") },
  { id: "chandi-archana", temple_id: "cuttack-chandi", kind: "seva", price_paise: 10100,
    name: L("Archana", "ଅର୍ଚ୍ଚନା", "अर्चना"),
    description: L("Offering of flowers in your name.", "ଆପଣଙ୍କ ନାମରେ ଫୁଲ ଅର୍ପଣ।", "आपके नाम से फूल का अर्पण।") },
  { id: "lingaraj-grah-pravesh", temple_id: "lingaraj", kind: "grah_pravesh", price_paise: 510000,
    name: L("Grah Pravesh Puja", "ଗୃହ ପ୍ରବେଶ ପୂଜା", "गृह प्रवेश पूजा"),
    description: L("A pandit performs the house-warming puja at your home.", "ପଣ୍ଡିତ ଆପଣଙ୍କ ଘରେ ଗୃହ ପ୍ରବେଶ ପୂଜା କରିବେ।", "पंडित आपके घर पर गृह प्रवेश पूजा करेंगे।") },
  { id: "chandi-grah-pravesh", temple_id: "cuttack-chandi", kind: "grah_pravesh", price_paise: 510000,
    name: L("Grah Pravesh Puja", "ଗୃହ ପ୍ରବେଶ ପୂଜା", "गृह प्रवेश पूजा"),
    description: L("A pandit performs the house-warming puja at your home.", "ପଣ୍ଡିତ ଆପଣଙ୍କ ଘରେ ଗୃହ ପ୍ରବେଶ ପୂଜା କରିବେ।", "पंडित आपके घर पर गृह प्रवेश पूजा करेंगे।") },
];

/** Sample profiles: replace with real pandits later. Keyed by temple. */
type TemplePandit = Pandit & { temple_id: string };
const samplePandits: TemplePandit[] = [
  { id: "pandit-1", temple_id: "lingaraj", years_experience: 18, languages: ["or", "hi"],
    name: L("Pandit R. Mishra (sample)", "ପଣ୍ଡିତ ଆର୍. ମିଶ୍ର (ନମୁନା)", "पंडित आर. मिश्र (नमूना)"),
    speciality: L("Grah Pravesh, Vastu Shanti", "ଗୃହ ପ୍ରବେଶ, ବାସ୍ତୁ ଶାନ୍ତି", "गृह प्रवेश, वास्तु शांति") },
  { id: "pandit-2", temple_id: "cuttack-chandi", years_experience: 12, languages: ["or", "hi", "en"],
    name: L("Pandit S. Panda (sample)", "ପଣ୍ଡିତ ଏସ୍. ପଣ୍ଡା (ନମୁନା)", "पंडित एस. पंडा (नमूना)"),
    speciality: L("Grah Pravesh, Satyanarayan Puja", "ଗୃହ ପ୍ରବେଶ, ସତ୍ୟନାରାୟଣ ପୂଜା", "गृह प्रवेश, सत्यनारायण पूजा") },
];

const dayAt = (offsetDays: number, h: number, m: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(h, m, 0, 0);
  return d;
};

/** Remaining capacity changes as sample bookings are made in this session. */
const taken = new Map<string, number>();
const SEP = "|";

/** Slots for the next BOOKING.slotDaysAhead days, starting tomorrow. One slot per day is already full. */
function sampleSlots(sevaId: string): SevaSlot[] {
  const out: SevaSlot[] = [];
  for (let day = 1; day <= BOOKING.slotDaysAhead; day++) {
    BOOKING.slotTimes.forEach(([h, m], i) => {
      const id = [sevaId, day, i].join(SEP);
      const preBooked = (day + i) % 3 === 0 ? BOOKING.slotCapacity : (day * 2 + i) % 4;
      out.push({
        id, seva_id: sevaId, starts_at: dayAt(day, h, m).toISOString(), capacity: BOOKING.slotCapacity,
        remaining: Math.max(0, BOOKING.slotCapacity - preBooked - (taken.get(id) ?? 0)),
      });
    });
  }
  return out;
}

const sampleSlot = (slotId: string) => sampleSlots(slotId.split(SEP)[0]).find((s) => s.id === slotId);

/** Mirrors POST /v1/bookings/reserve: false = 409 Slot Full (nothing is debited). */
export function reserveSampleSlot(slotId: string): boolean {
  const slot = sampleSlot(slotId);
  if (!slot || slot.remaining <= 0) return false;
  taken.set(slotId, (taken.get(slotId) ?? 0) + 1);
  return true;
}

/** FAILED or expired payments release the slot lock. */
export function releaseSampleSlot(slotId: string) {
  const n = taken.get(slotId) ?? 0;
  if (n > 0) taken.set(slotId, n - 1);
}

/** Placeholder muhurats, not calculated from a real Panji. */
const sampleMuhurats: Muhurat[] = [
  [3, 7, 15, 9, 40], [7, 10, 5, 12, 20], [12, 6, 50, 8, 30], [18, 11, 10, 13, 0],
].map(([day, h1, m1, h2, m2], i) => ({
  id: `muhurat-${i + 1}`,
  starts_at: dayAt(day, h1, m1).toISOString(),
  ends_at: dayAt(day, h2, m2).toISOString(),
  is_mock: true,
}));

const sevasStore = createStore(sampleSevas);
const panditsStore = createStore(samplePandits);
const muhuratsStore = createStore(sampleMuhurats);

// Other features (life-need suggestions) read seva names and prices through a
// contract, so they never import this feature.
const publishSevas = () => sevaSummaries.set(sevasStore.get());
publishSevas();
sevasStore.subscribe(publishSevas);

/** Subscribe a component to the catalogue; it re-renders when server data arrives. */
export function useBookingCatalog() {
  useStore(sevasStore);
  useStore(panditsStore);
  return { muhurats: useStore(muhuratsStore) };
}

// Lookup maps, rebuilt only when the lists change.
const sevaMap = derive(sevasStore, (list) => new Map(list.map((x) => [x.id, x])));
const panditMaps = derive(panditsStore, (list) => ({
  byId: new Map(list.map((x) => [x.id, x])),
  byTemple: new Map(list.map((x) => [x.temple_id, x])),
}));

export const sevaById = (id?: string) => (id ? sevaMap().get(id) : undefined);
export const panditById = (id?: string) => (id ? panditMaps().byId.get(id) : undefined);
export const panditForTemple = (templeId?: string) => (templeId ? panditMaps().byTemple.get(templeId) : undefined);
export const sevasForTemple = (templeId: string) => sevasStore.get().filter((x) => x.temple_id === templeId);

const TemplePanditSchema = PanditSchema.extend({ temple_id: z.string() });

/** Refreshes sevas, pandits and muhurats from the server. */
export const syncBookingCatalog = () =>
  Promise.all([
    syncDataset({ name: "sevas", store: sevasStore, paths: [ENDPOINTS.sevas], schema: z.array(SevaOfferingSchema).min(1) }),
    syncDataset({ name: "pandits", store: panditsStore, paths: [ENDPOINTS.pandits], schema: z.array(TemplePanditSchema) }),
    syncDataset({ name: "muhurats", store: muhuratsStore, paths: [ENDPOINTS.muhurats], schema: z.array(MuhuratSchema) }),
  ]);

/**
 * Bookable slots for a seva. Capacity changes as people book, so slots are
 * always read fresh and never saved for offline use. `refreshKey` re-reads
 * them (pass something that changes after a booking attempt).
 */
export function useSlots(sevaId: string | undefined, refreshKey: unknown): { slots: SevaSlot[]; loading: boolean; failed: boolean } {
  const [state, setState] = useState<{ slots: SevaSlot[]; loading: boolean; failed: boolean }>({ slots: [], loading: API.enabled, failed: false });
  useEffect(() => {
    if (!sevaId) return;
    if (!API.enabled) { setState({ slots: sampleSlots(sevaId), loading: false, failed: false }); return; }
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, failed: false }));
    apiGet<unknown>(ENDPOINTS.slots(sevaId))
      .then((raw) => {
        const parsed = z.array(SevaSlotSchema).safeParse(dropNulls(raw));
        if (!cancelled) setState({ slots: parsed.success ? parsed.data : [], loading: false, failed: !parsed.success });
      })
      .catch(() => { if (!cancelled) setState({ slots: [], loading: false, failed: true }); });
    return () => { cancelled = true; };
  }, [sevaId, refreshKey]);
  return state;
}
