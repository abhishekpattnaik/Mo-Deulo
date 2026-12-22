/** ⚠️ MOCK booking history covering every payment and ritual status. */
import type { Booking } from "@modeula/shared-types";
import { BOOKING } from "@/config";
import { sevaById } from "./sevas";

const at = (offsetDays: number, h: number, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

const make = (
  n: number, sevaId: string, slotAt: string,
  payment: Booking["payment_status"], fulfilment: Booking["fulfilment_status"],
  extra: Partial<Booking> = {},
): Booking => {
  const seva = sevaById(sevaId)!;
  return {
    id: `${BOOKING.sampleIdPrefix}${n}`, seva_id: seva.id, temple_id: seva.temple_id, kind: seva.kind,
    slot_at: slotAt, amount_paise: seva.price_paise, devotee_name: "Sample Devotee",
    created_at: at(-14, 9), payment_status: payment, fulfilment_status: fulfilment, ...extra,
  };
};

export const isMockBooking = (id: string) => id.startsWith(BOOKING.sampleIdPrefix);

export const bookingHistory: Booking[] = [
  make(1, "lingaraj-archana", at(2, 10), "paid", "accepted"),
  make(2, "chandi-grah-pravesh", at(5, 7, 15), "paid", "assigned_to_pandit",
    { pandit_id: "pandit-2", address: "Plot 12, Sample Nagar, Cuttack" }),
  make(3, "lingaraj-rudrabhishek", at(-3, 6, 30), "paid", "completed", { gotra: "Kashyapa" }),
  make(4, "chandi-kumkum", at(-1, 18, 30), "paid", "missed"),
  make(5, "lingaraj-deepa", at(-6, 18, 30), "refund_pending", "missed"),
  make(6, "chandi-archana", at(-10, 10), "refunded", "missed"),
  make(7, "lingaraj-archana", at(-2, 10), "failed", null),
];
