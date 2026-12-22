/** ⚠️ MOCK trust worklist. Only PAID bookings reach it: the ritual track starts after payment. */
import type { FulfilmentStatus } from "@modeula/shared-types";
import { at, type TempleId } from "@/shared/catalog";

export interface WorklistRow {
  booking_id: string;
  temple_id: TempleId;
  slot_at: string;
  seva: string;
  devotee_name: string;
  gotra?: string;
  address?: string;
  amount_paise: number;
  fulfilment_status: FulfilmentStatus;
  pandit_id?: string;
}

export const worklist: WorklistRow[] = [
  { booking_id: "MD-SAMPLE101", temple_id: "lingaraj", slot_at: at("2026-12-23", "06:30"), seva: "Rudrabhishek", devotee_name: "Sample Devotee A", gotra: "Kashyapa", amount_paise: 50100, fulfilment_status: "assigned_to_pandit", pandit_id: "pandit-1" },
  { booking_id: "MD-SAMPLE102", temple_id: "lingaraj", slot_at: at("2026-12-23", "06:30"), seva: "Archana", devotee_name: "Sample Devotee B", amount_paise: 10100, fulfilment_status: "accepted" },
  { booking_id: "MD-SAMPLE103", temple_id: "lingaraj", slot_at: at("2026-12-23", "10:00"), seva: "Archana", devotee_name: "Sample Devotee C", gotra: "Bharadwaja", amount_paise: 10100, fulfilment_status: "awaiting_trust" },
  { booking_id: "MD-SAMPLE104", temple_id: "lingaraj", slot_at: at("2026-12-23", "10:00"), seva: "Deepa Dana", devotee_name: "Sample Devotee D", amount_paise: 5100, fulfilment_status: "awaiting_trust" },
  { booking_id: "MD-SAMPLE105", temple_id: "lingaraj", slot_at: at("2026-12-23", "18:30"), seva: "Rudrabhishek", devotee_name: "Sample Devotee E", gotra: "Vatsa", amount_paise: 50100, fulfilment_status: "accepted" },
  { booking_id: "MD-SAMPLE106", temple_id: "lingaraj", slot_at: at("2026-12-24", "06:30"), seva: "Deepa Dana", devotee_name: "Sample Devotee F", amount_paise: 5100, fulfilment_status: "awaiting_trust" },
  { booking_id: "MD-SAMPLE107", temple_id: "lingaraj", slot_at: at("2026-12-24", "07:15"), seva: "Grah Pravesh Puja", devotee_name: "Sample Devotee G", address: "Plot 12, Sample Nagar, Bhubaneswar", amount_paise: 510000, fulfilment_status: "accepted" },
  { booking_id: "MD-SAMPLE201", temple_id: "cuttack-chandi", slot_at: at("2026-12-23", "06:30"), seva: "Chandi Path", devotee_name: "Sample Devotee H", gotra: "Kaundinya", amount_paise: 70100, fulfilment_status: "awaiting_trust" },
  { booking_id: "MD-SAMPLE202", temple_id: "cuttack-chandi", slot_at: at("2026-12-23", "10:00"), seva: "Kumkum Archana", devotee_name: "Sample Devotee I", amount_paise: 15100, fulfilment_status: "assigned_to_pandit", pandit_id: "pandit-2" },
  { booking_id: "MD-SAMPLE203", temple_id: "cuttack-chandi", slot_at: at("2026-12-23", "18:30"), seva: "Archana", devotee_name: "Sample Devotee J", amount_paise: 10100, fulfilment_status: "completed", pandit_id: "pandit-4" },
  { booking_id: "MD-SAMPLE204", temple_id: "cuttack-chandi", slot_at: at("2026-12-24", "10:00"), seva: "Chandi Path", devotee_name: "Sample Devotee K", gotra: "Kashyapa", amount_paise: 70100, fulfilment_status: "accepted" },
];


export interface RitualRow {
  id: string;
  temple_id: TempleId;
  ritual_type: "aarti" | "live_chant";
  title: { en: string; or?: string; hi?: string };
  /** "HH:MM" in the temple's local time. */
  starts_at: string;
  /** 0 = Sunday … 6 = Saturday. */
  days_of_week: number[];
  is_mock: boolean;
}

const DAILY = [0, 1, 2, 3, 4, 5, 6];

/** ⚠️ MOCK ritual times. Not the temples' real timings. */
export const rituals: RitualRow[] = [
  { id: "ritual-1", temple_id: "lingaraj", ritual_type: "aarti", title: { en: "Mangala Aarti", or: "ମଙ୍ଗଳ ଆରତି", hi: "मंगला आरती" }, starts_at: "06:00", days_of_week: DAILY, is_mock: true },
  { id: "ritual-2", temple_id: "lingaraj", ritual_type: "aarti", title: { en: "Sandhya Aarti", or: "ସନ୍ଧ୍ୟା ଆରତି", hi: "संध्या आरती" }, starts_at: "19:00", days_of_week: DAILY, is_mock: true },
  { id: "ritual-3", temple_id: "cuttack-chandi", ritual_type: "live_chant", title: { en: "Morning Chant", or: "ପ୍ରଭାତ କୀର୍ତ୍ତନ", hi: "प्रातः कीर्तन" }, starts_at: "05:30", days_of_week: DAILY, is_mock: true },
  { id: "ritual-4", temple_id: "cuttack-chandi", ritual_type: "aarti", title: { en: "Sandhya Aarti", or: "ସନ୍ଧ୍ୟା ଆରତି", hi: "संध्या आरती" }, starts_at: "18:30", days_of_week: DAILY, is_mock: true },
];

export interface FeedRow {
  id: string;
  /** Null for a post from the platform. */
  temple_id: string | null;
  kind: "announcement" | "festival" | "shloka" | "darshan";
  title: { en: string; or?: string; hi?: string };
  body: { en: string; or?: string; hi?: string };
  verse?: string | null;
  source?: string | null;
  event_date?: string | null;
  darshan_id?: string | null;
  publish_at: string;
  expires_at?: string | null;
  /** The post's photos, in order: up to five. */
  images?: string[];
  is_mock: boolean;
}

/** ⚠️ MOCK feed posts. */
export const feedPosts: FeedRow[] = [
  { id: "post-1", temple_id: null, kind: "shloka", is_mock: true, publish_at: at("2026-12-22", "06:00"), source: "Bhagavad Gita 2.47",
    verse: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।", title: { en: "Shloka of the day" },
    body: { en: "You have a right to your work alone, never to its fruits." } },
  { id: "post-2", temple_id: "lingaraj", kind: "announcement", is_mock: true, publish_at: at("2026-12-22", "06:00"),
    title: { en: "A note from the temple office" }, body: { en: "This is a sample post. The temple trust will share its announcements here." } },
  { id: "post-3", temple_id: "cuttack-chandi", kind: "darshan", is_mock: true, publish_at: at("2026-12-22", "06:00"),
    title: { en: "Sandhya Aarti this evening" }, body: { en: "Join the evening aarti from wherever you are. (Sample post)" } },
];
