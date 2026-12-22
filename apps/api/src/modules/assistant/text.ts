/**
 * Answer wording, per language. These templates are the only source of answer
 * text: every value they print is passed in from a database row.
 * (Odia and Hindi are drafts awaiting native-speaker review.)
 */
import type { Locale } from "../../config/constants.js";

export interface Citation { table: string; id: string }

const TIME_ZONE = "Asia/Kolkata";
const time = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: TIME_ZONE });
const day = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: TIME_ZONE });
const money = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;

type DarshanItem = { title: string; state: string; at: Date | null };
type BookingItem = { id: string; seva: string; at: Date; payment: string; ritual: string | null };

interface Templates {
  noAnswer: string;
  unavailable: string;
  whichTemple: string;
  signInForBookings: string;
  noBookings: string;
  sampleNote: string;
  state: Record<string, string>;
  payment: Record<string, string>;
  ritual: Record<string, string>;
  panji(v: { date: string; tithi: string; paksha: string; nakshatra: string; sunrise: string; sunset: string; festivals: string[]; sample: boolean }): string;
  darshan(v: { temple: string; items: DarshanItem[] }): string;
  sevas(v: { temple: string; items: { name: string; pricePaise: number }[] }): string;
  bookings(v: { items: BookingItem[] }): string;
}

const en: Templates = {
  noAnswer: "I don't have that information. You can ask about today's Panji, darshan timings, seva prices or your bookings, or contact the temple office.",
  unavailable: "The assistant is not available right now. Please try again later.",
  whichTemple: "Which temple do you mean? Please name the temple.",
  signInForBookings: "Please open My Bookings to see your bookings.",
  noBookings: "You have no bookings yet.",
  sampleNote: " (sample data)",
  state: { upcoming: "upcoming", awaiting_broadcast: "awaiting broadcast", live: "live now", replay: "replay available", unavailable: "unavailable" },
  payment: { pending: "payment pending", paid: "paid", refund_pending: "refund in progress", refunded: "refunded", failed: "payment failed" },
  ritual: { awaiting_trust: "awaiting temple confirmation", accepted: "accepted by temple", assigned_to_pandit: "assigned to pandit", completed: "completed", missed: "missed" },
  panji(v) {
    const fest = v.festivals.length ? ` Festival: ${v.festivals.join(", ")}.` : "";
    return `Panji for ${v.date}${v.sample ? this.sampleNote : ""}: Tithi ${v.tithi}, ${v.paksha}. Nakshatra ${v.nakshatra}. Sunrise ${v.sunrise}, sunset ${v.sunset}.${fest}`;
  },
  darshan(v) {
    return `Darshan at ${v.temple}: ` + v.items.map((i) => `${i.title} is ${this.state[i.state] ?? i.state}${i.at && i.state !== "live" ? ` (${time(i.at)})` : ""}`).join("; ") + ".";
  },
  sevas(v) {
    return `Sevas at ${v.temple}: ` + v.items.map((i) => `${i.name} ${money(i.pricePaise)}`).join("; ") + ".";
  },
  bookings(v) {
    return "Your bookings: " + v.items.map((i) => `${i.seva} on ${day(i.at)}, ${time(i.at)} (${this.payment[i.payment] ?? i.payment}${i.ritual ? `, ${this.ritual[i.ritual] ?? i.ritual}` : ""})`).join("; ") + ".";
  },
};

const hi: Templates = {
  noAnswer: "मेरे पास यह जानकारी नहीं है। आप आज की पंजी, दर्शन का समय, सेवा का मूल्य या अपनी बुकिंग के बारे में पूछ सकते हैं, या मंदिर कार्यालय से संपर्क करें।",
  unavailable: "सहायक अभी उपलब्ध नहीं है। कृपया बाद में प्रयास करें।",
  whichTemple: "आप किस मंदिर के बारे में पूछ रहे हैं? कृपया मंदिर का नाम बताएं।",
  signInForBookings: "अपनी बुकिंग देखने के लिए कृपया \"मेरी बुकिंग\" खोलें।",
  noBookings: "अभी आपकी कोई बुकिंग नहीं है।",
  sampleNote: " (नमूना डेटा)",
  state: { upcoming: "आगामी", awaiting_broadcast: "प्रसारण की प्रतीक्षा", live: "अभी लाइव", replay: "रीप्ले उपलब्ध", unavailable: "उपलब्ध नहीं" },
  payment: { pending: "भुगतान लंबित", paid: "भुगतान हो गया", refund_pending: "रिफंड जारी है", refunded: "रिफंड हो गया", failed: "भुगतान असफल" },
  ritual: { awaiting_trust: "मंदिर की पुष्टि की प्रतीक्षा", accepted: "मंदिर ने स्वीकार किया", assigned_to_pandit: "पंडित को सौंपा गया", completed: "संपन्न", missed: "नहीं हो सकी" },
  panji(v) {
    const fest = v.festivals.length ? ` पर्व: ${v.festivals.join(", ")}।` : "";
    return `${v.date} की पंजी${v.sample ? this.sampleNote : ""}: तिथि ${v.tithi}, ${v.paksha}। नक्षत्र ${v.nakshatra}। सूर्योदय ${v.sunrise}, सूर्यास्त ${v.sunset}।${fest}`;
  },
  darshan(v) {
    return `${v.temple} में दर्शन: ` + v.items.map((i) => `${i.title} — ${this.state[i.state] ?? i.state}${i.at && i.state !== "live" ? ` (${time(i.at)})` : ""}`).join("; ") + "।";
  },
  sevas(v) {
    return `${v.temple} की सेवाएं: ` + v.items.map((i) => `${i.name} ${money(i.pricePaise)}`).join("; ") + "।";
  },
  bookings(v) {
    return "आपकी बुकिंग: " + v.items.map((i) => `${i.seva}, ${day(i.at)}, ${time(i.at)} (${this.payment[i.payment] ?? i.payment}${i.ritual ? `, ${this.ritual[i.ritual] ?? i.ritual}` : ""})`).join("; ") + "।";
  },
};

const or: Templates = {
  noAnswer: "ମୋ ପାଖରେ ଏହି ସୂଚନା ନାହିଁ। ଆପଣ ଆଜିର ପଞ୍ଜିକା, ଦର୍ଶନ ସମୟ, ସେବାର ମୂଲ୍ୟ କିମ୍ବା ଆପଣଙ୍କ ବୁକିଂ ବିଷୟରେ ପଚାରିପାରିବେ, କିମ୍ବା ମନ୍ଦିର କାର୍ଯ୍ୟାଳୟ ସହ ଯୋଗାଯୋଗ କରନ୍ତୁ।",
  unavailable: "ସହାୟକ ଏବେ ଉପଲବ୍ଧ ନାହିଁ। ଦୟାକରି ପରେ ଚେଷ୍ଟା କରନ୍ତୁ।",
  whichTemple: "ଆପଣ କେଉଁ ମନ୍ଦିର ବିଷୟରେ ପଚାରୁଛନ୍ତି? ଦୟାକରି ମନ୍ଦିରର ନାମ କୁହନ୍ତୁ।",
  signInForBookings: "ଆପଣଙ୍କ ବୁକିଂ ଦେଖିବାକୁ ଦୟାକରି \"ମୋ ବୁକିଂ\" ଖୋଲନ୍ତୁ।",
  noBookings: "ଏବେ ଆପଣଙ୍କର କୌଣସି ବୁକିଂ ନାହିଁ।",
  sampleNote: " (ନମୁନା ତଥ୍ୟ)",
  state: { upcoming: "ଆସୁଛି", awaiting_broadcast: "ପ୍ରସାରଣ ଅପେକ୍ଷାରେ", live: "ଏବେ ଲାଇଭ୍", replay: "ପୁନଃପ୍ରସାରଣ ଉପଲବ୍ଧ", unavailable: "ଉପଲବ୍ଧ ନାହିଁ" },
  payment: { pending: "ପେମେଣ୍ଟ ବାକି", paid: "ପେମେଣ୍ଟ ହୋଇଛି", refund_pending: "ରିଫଣ୍ଡ ଚାଲିଛି", refunded: "ରିଫଣ୍ଡ ହୋଇଛି", failed: "ପେମେଣ୍ଟ ବିଫଳ" },
  ritual: { awaiting_trust: "ମନ୍ଦିରର ନିଶ୍ଚିତକରଣ ଅପେକ୍ଷାରେ", accepted: "ମନ୍ଦିର ଗ୍ରହଣ କରିଛି", assigned_to_pandit: "ପଣ୍ଡିତଙ୍କୁ ଦାୟିତ୍ୱ ଦିଆଯାଇଛି", completed: "ସମ୍ପୂର୍ଣ୍ଣ", missed: "ହୋଇପାରିଲା ନାହିଁ" },
  panji(v) {
    const fest = v.festivals.length ? ` ପର୍ବ: ${v.festivals.join(", ")}।` : "";
    return `${v.date} ର ପଞ୍ଜିକା${v.sample ? this.sampleNote : ""}: ତିଥି ${v.tithi}, ${v.paksha}। ନକ୍ଷତ୍ର ${v.nakshatra}। ସୂର୍ଯ୍ୟୋଦୟ ${v.sunrise}, ସୂର୍ଯ୍ୟାସ୍ତ ${v.sunset}।${fest}`;
  },
  darshan(v) {
    return `${v.temple} ରେ ଦର୍ଶନ: ` + v.items.map((i) => `${i.title} — ${this.state[i.state] ?? i.state}${i.at && i.state !== "live" ? ` (${time(i.at)})` : ""}`).join("; ") + "।";
  },
  sevas(v) {
    return `${v.temple} ର ସେବା: ` + v.items.map((i) => `${i.name} ${money(i.pricePaise)}`).join("; ") + "।";
  },
  bookings(v) {
    return "ଆପଣଙ୍କ ବୁକିଂ: " + v.items.map((i) => `${i.seva}, ${day(i.at)}, ${time(i.at)} (${this.payment[i.payment] ?? i.payment}${i.ritual ? `, ${this.ritual[i.ritual] ?? i.ritual}` : ""})`).join("; ") + "।";
  },
};

export const TEXT: Record<Locale, Templates> = { en, hi, or };
