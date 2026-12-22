/**
 * ⚠️ MOCK portal data (Phase 1). Dates are fixed sample days, not "today",
 * so pages render identically on the server and in the browser.
 * Channel and video IDs are placeholders, not real YouTube IDs.
 */
import type { FulfilmentStatus, PaymentStatus } from "@modeula/shared-types";

export const temples = [
  { id: "lingaraj", name: "Lingaraj Temple", city: "Bhubaneswar" },
  { id: "cuttack-chandi", name: "Cuttack Chandi Temple", city: "Cuttack" },
] as const;
export type TempleId = (typeof temples)[number]["id"];
export const templeName = (id: string) => temples.find((t) => t.id === id)?.name ?? id;

export const pandits = [
  { id: "pandit-1", temple_id: "lingaraj", name: "Pandit R. Mishra (sample)" },
  { id: "pandit-3", temple_id: "lingaraj", name: "Pandit B. Dash (sample)" },
  { id: "pandit-2", temple_id: "cuttack-chandi", name: "Pandit S. Panda (sample)" },
  { id: "pandit-4", temple_id: "cuttack-chandi", name: "Pandit A. Rath (sample)" },
];

export const SAMPLE_DAYS = ["2026-12-23", "2026-12-24"] as const;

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

const at = (day: string, time: string) => `${day}T${time}:00+05:30`;

/** Only PAID bookings reach a trust worklist: the ritual track starts after payment. */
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

export type ApprovalStatus = "pending" | "approved" | "rejected";
export interface StreamRequest {
  id: string;
  temple_id: TempleId;
  channel_name: string;
  channel_id: string;
  video_id: string;
  title: string;
  scheduled_at: string;
  submitted_by: string;
  status: ApprovalStatus;
}

export const streamRequests: StreamRequest[] = [
  { id: "yt-1", temple_id: "lingaraj", channel_name: "Lingaraj Temple (sample channel)", channel_id: "UC-SAMPLE-0001", video_id: "SAMPLE-VID-01", title: "Sandhya Aarti", scheduled_at: at("2026-12-23", "19:00"), submitted_by: "Trust office, Lingaraj", status: "pending" },
  { id: "yt-2", temple_id: "cuttack-chandi", channel_name: "Cuttack Chandi (sample channel)", channel_id: "UC-SAMPLE-0002", video_id: "SAMPLE-VID-02", title: "Sandhya Aarti", scheduled_at: at("2026-12-23", "18:30"), submitted_by: "Trust office, Cuttack Chandi", status: "pending" },
  { id: "yt-3", temple_id: "cuttack-chandi", channel_name: "Unverified uploader (sample)", channel_id: "UC-SAMPLE-0099", video_id: "SAMPLE-VID-03", title: "Special Puja", scheduled_at: at("2026-12-24", "09:00"), submitted_by: "Trust office, Cuttack Chandi", status: "pending" },
  { id: "yt-4", temple_id: "lingaraj", channel_name: "Lingaraj Temple (sample channel)", channel_id: "UC-SAMPLE-0001", video_id: "SAMPLE-VID-04", title: "Mangala Aarti", scheduled_at: at("2026-12-23", "06:00"), submitted_by: "Trust office, Lingaraj", status: "approved" },
];

export interface ReconciliationAlert {
  id: string;
  booking_id: string;
  temple_id: TempleId;
  seva: string;
  amount_paise: number;
  payment_status: PaymentStatus;
  reason: string;
  raised_at: string;
}

export const reconciliationAlerts: ReconciliationAlert[] = [
  { id: "rc-1", booking_id: "MD-SAMPLE301", temple_id: "lingaraj", seva: "Deepa Dana", amount_paise: 5100, payment_status: "refund_pending", reason: "Payment arrived after the 10-minute slot hold expired", raised_at: at("2026-12-22", "18:42") },
  { id: "rc-2", booking_id: "MD-SAMPLE302", temple_id: "cuttack-chandi", seva: "Kumkum Archana", amount_paise: 15100, payment_status: "refund_pending", reason: "Ritual missed; devotee asked for a refund", raised_at: at("2026-12-22", "20:05") },
];

export const FULFILMENT_LABEL: Record<FulfilmentStatus, string> = {
  awaiting_trust: "Awaiting trust",
  accepted: "Accepted",
  assigned_to_pandit: "Assigned to pandit",
  completed: "Completed",
  missed: "Missed",
};
