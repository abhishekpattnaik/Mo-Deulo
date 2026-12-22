import type { Booking } from "@modeula/shared-types";
import type { StatusTone } from "./StatusPill";

export const paymentTone = (s: Booking["payment_status"]): StatusTone =>
  s === "paid" ? "success" : s === "failed" ? "error" : s === "refunded" ? "neutral" : "warning";

export const fulfilmentTone = (s: NonNullable<Booking["fulfilment_status"]>): StatusTone =>
  s === "completed" ? "success" : s === "missed" ? "error" : s === "awaiting_trust" ? "warning" : "neutral";

/** Upcoming = paid, ritual still ahead and not yet finished. Everything else is history. */
export function isUpcoming(b: Booking, now = Date.now()): boolean {
  return (
    b.payment_status === "paid" &&
    b.fulfilment_status !== null &&
    b.fulfilment_status !== "completed" &&
    b.fulfilment_status !== "missed" &&
    new Date(b.slot_at).getTime() >= now
  );
}
