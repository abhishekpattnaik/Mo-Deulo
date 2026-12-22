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

