import { z } from "zod";
import { IdSchema, IsoDateTimeSchema, LocalizedTextSchema, PaiseSchema } from "./common";

// Two independent state machines (docs/01 §5).
export const PaymentStatusSchema = z.enum(["pending", "paid", "refund_pending", "refunded", "failed"]);
export const FulfilmentStatusSchema = z.enum([
  "awaiting_trust", "accepted", "assigned_to_pandit", "completed", "missed",
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;
export type FulfilmentStatus = z.infer<typeof FulfilmentStatusSchema>;

export const SevaOfferingSchema = z.object({
  id: IdSchema,
  temple_id: IdSchema,
  name: LocalizedTextSchema,
  description: LocalizedTextSchema,
  price_paise: PaiseSchema,
  kind: z.enum(["seva", "grah_pravesh"]),
});
export type SevaOffering = z.infer<typeof SevaOfferingSchema>;

export const BookingSchema = z.object({
  id: IdSchema,
  seva_id: IdSchema,
  temple_id: IdSchema,
  slot_at: IsoDateTimeSchema,
  amount_paise: PaiseSchema,
  payment_status: PaymentStatusSchema,
  /** null until payment_status === "paid" (ritual track starts only after PAID). */
  fulfilment_status: FulfilmentStatusSchema.nullable(),
});
export type Booking = z.infer<typeof BookingSchema>;
