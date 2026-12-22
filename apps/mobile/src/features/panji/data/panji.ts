/**
 * ⚠️ MOCK PANJI DATA — NOT ASTRONOMICALLY ACCURATE.
 * Values cycle through plausible names so the UI can be reviewed. Every entry
 * carries `mock.is_mock = true` and the UI shows a "Sample data" badge.
 * Licensed Odia Panji data replaces this in Phase 5.
 */
import type { LocalizedText, PanjiEntry } from "@modeula/shared-types";
import { WEEKDAYS } from "@modeula/ui-tokens";
import { PANJI } from "@/config";
import { sampleCities as cities } from "@/core/catalog";
import { isoDate } from "@/core/format";

const L = (en: string, or: string, hi: string): LocalizedText => ({ en, or, hi });

const TITHIS = [
  L("Pratipada", "ପ୍ରତିପଦ", "प्रतिपदा"), L("Dwitiya", "ଦ୍ୱିତୀୟା", "द्वितीया"), L("Tritiya", "ତୃତୀୟା", "तृतीया"),
  L("Chaturthi", "ଚତୁର୍ଥୀ", "चतुर्थी"), L("Panchami", "ପଞ୍ଚମୀ", "पंचमी"), L("Shashthi", "ଷଷ୍ଠୀ", "षष्ठी"),
  L("Saptami", "ସପ୍ତମୀ", "सप्तमी"), L("Ashtami", "ଅଷ୍ଟମୀ", "अष्टमी"), L("Navami", "ନବମୀ", "नवमी"),
  L("Dashami", "ଦଶମୀ", "दशमी"), L("Ekadashi", "ଏକାଦଶୀ", "एकादशी"), L("Dwadashi", "ଦ୍ୱାଦଶୀ", "द्वादशी"),
  L("Trayodashi", "ତ୍ରୟୋଦଶୀ", "त्रयोदशी"), L("Chaturdashi", "ଚତୁର୍ଦ୍ଦଶୀ", "चतुर्दशी"),
];
const PURNIMA = L("Purnima", "ପୂର୍ଣ୍ଣିମା", "पूर्णिमा");
const AMAVASYA = L("Amavasya", "ଅମାବାସ୍ୟା", "अमावस्या");
const SHUKLA = L("Shukla Paksha", "ଶୁକ୍ଳ ପକ୍ଷ", "शुक्ल पक्ष");
const KRISHNA = L("Krishna Paksha", "କୃଷ୍ଣ ପକ୍ଷ", "कृष्ण पक्ष");

const NAKSHATRAS = [
  L("Ashwini", "ଅଶ୍ୱିନୀ", "अश्विनी"), L("Bharani", "ଭରଣୀ", "भरणी"), L("Krittika", "କୃତ୍ତିକା", "कृत्तिका"),
  L("Rohini", "ରୋହିଣୀ", "रोहिणी"), L("Mrigashira", "ମୃଗଶିରା", "मृगशिरा"), L("Ardra", "ଆର୍ଦ୍ରା", "आर्द्रा"),
  L("Punarvasu", "ପୁନର୍ବସୁ", "पुनर्वसु"), L("Pushya", "ପୁଷ୍ୟା", "पुष्य"), L("Ashlesha", "ଅଶ୍ଳେଷା", "आश्लेषा"),
  L("Magha", "ମଘା", "मघा"),
];
const YOGAS = [
  L("Vishkambha", "ବିଷ୍କମ୍ଭ", "विष्कम्भ"), L("Priti", "ପ୍ରୀତି", "प्रीति"), L("Ayushman", "ଆୟୁଷ୍ମାନ", "आयुष्मान"),
  L("Saubhagya", "ସୌଭାଗ୍ୟ", "सौभाग्य"), L("Shobhana", "ଶୋଭନ", "शोभन"), L("Siddhi", "ସିଦ୍ଧି", "सिद्धि"),
];
/** Day offset → the observance on that sample day. `key` is the stable name other features match on. */
const FESTIVALS: Record<number, { key: string; name: LocalizedText }> = {
  0: { key: "sample", name: L("Sample Utsav (mock festival)", "ନମୁନା ଉତ୍ସବ (ନମୁନା ପର୍ବ)", "नमूना उत्सव (नमूना पर्व)") },
  4: { key: "ekadashi", name: L("Ekadashi Vrat", "ଏକାଦଶୀ ବ୍ରତ", "एकादशी व्रत") },
  14: { key: "purnima", name: L("Purnima Vrat", "ପୂର୍ଣ୍ଣିମା ବ୍ରତ", "पूर्णिमा व्रत") },
  25: { key: "ekadashi", name: L("Ekadashi Vrat", "ଏକାଦଶୀ ବ୍ରତ", "एकादशी व्रत") },
};

/** PANJI.daysAhead days starting today, for each sample city. */
function build(): PanjiEntry[] {
  const out: PanjiEntry[] = [];
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  cities.forEach((city, c) => {
    for (let i = 0; i < PANJI.daysAhead; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const lunar = i % 30; // 0-13 shukla, 14 purnima, 15-28 krishna, 29 amavasya
      const tithi = lunar === 14 ? PURNIMA : lunar === 29 ? AMAVASYA : TITHIS[lunar % 15];
      // Every 3rd day the Panji prescribes a colour that differs from the weekday
      // palette, so the "Panji wins once a city is selected" rule is visible.
      const lucky = i % 3 === 0 ? WEEKDAYS[(d.getDay() + 3 + c) % 7] : undefined;
      const fest = FESTIVALS[i];
      out.push({
        date: isoDate(d),
        city_id: city.id,
        tithi,
        paksha: lunar < 15 ? SHUKLA : KRISHNA,
        nakshatra: NAKSHATRAS[(i + c) % NAKSHATRAS.length],
        yoga: YOGAS[(i + 2 * c) % YOGAS.length],
        lucky_colour: lucky,
        sunrise: c === 0 ? "06:14" : "06:13",
        sunset: c === 0 ? "17:12" : "17:11",
        festivals: fest ? [{ id: `${fest.key}-${isoDate(d)}`, name: fest.name }] : [],
        source_id: "mock-panji-v1",
        mock: { is_mock: true, note: "Placeholder values, not astronomically accurate" },
      });
    }
  });
  return out;
}

/** Bundled sample entries: the starting point and the offline fallback. */
export const samplePanjiEntries: PanjiEntry[] = build();

