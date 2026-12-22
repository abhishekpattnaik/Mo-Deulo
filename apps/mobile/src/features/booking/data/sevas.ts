/** ⚠️ MOCK seva catalogue, slots, pandits and muhurats. Prices and timings are placeholders. */
import type { LocalizedText, Muhurat, Pandit, SevaOffering, SevaSlot } from "@modeula/shared-types";
import { BOOKING } from "@/config";

const L = (en: string, or: string, hi: string): LocalizedText => ({ en, or, hi });

export const sevas: SevaOffering[] = [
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
export const pandits: (Pandit & { temple_id: string })[] = [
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
export function getSlots(sevaId: string): SevaSlot[] {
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

export const getSlot = (slotId: string) => getSlots(slotId.split(SEP)[0]).find((s) => s.id === slotId);

/** Mirrors POST /v1/bookings/reserve: false = 409 Slot Full (nothing is debited). */
export function reserveSlot(slotId: string): boolean {
  const slot = getSlot(slotId);
  if (!slot || slot.remaining <= 0) return false;
  taken.set(slotId, (taken.get(slotId) ?? 0) + 1);
  return true;
}

/** FAILED or expired payments release the slot lock. */
export function releaseSlot(slotId: string) {
  const n = taken.get(slotId) ?? 0;
  if (n > 0) taken.set(slotId, n - 1);
}

/** Placeholder muhurats, not calculated from a real Panji. */
export const muhurats: Muhurat[] = [
  [3, 7, 15, 9, 40], [7, 10, 5, 12, 20], [12, 6, 50, 8, 30], [18, 11, 10, 13, 0],
].map(([day, h1, m1, h2, m2], i) => ({
  id: `muhurat-${i + 1}`,
  starts_at: dayAt(day, h1, m1).toISOString(),
  ends_at: dayAt(day, h2, m2).toISOString(),
  is_mock: true,
}));

// Lookup maps for O(1) access from lists and receipts.
const sevaMap = new Map(sevas.map((x) => [x.id, x]));
const panditMap = new Map(pandits.map((x) => [x.id, x]));
const panditByTemple = new Map(pandits.map((x) => [x.temple_id, x]));
const muhuratMap = new Map(muhurats.map((x) => [x.id, x]));

export const sevaById = (id?: string) => (id ? sevaMap.get(id) : undefined);
export const panditById = (id?: string) => (id ? panditMap.get(id) : undefined);
export const panditForTemple = (templeId?: string) => (templeId ? panditByTemple.get(templeId) : undefined);
export const muhuratById = (id?: string | null) => (id ? muhuratMap.get(id) : undefined);
export const sevasForTemple = (templeId: string) => sevas.filter((x) => x.temple_id === templeId);
