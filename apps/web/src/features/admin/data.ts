/** ⚠️ MOCK admin queue. Channel and video IDs are placeholders, not real YouTube IDs. */
import type { PaymentStatus } from "@modeula/shared-types";
import { at, type TempleId } from "@/shared/catalog";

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

