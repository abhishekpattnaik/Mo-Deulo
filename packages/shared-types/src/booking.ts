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

/** A bookable time for a temple seva. `remaining === 0` is the 409 "Slot Full" case. */
export const SevaSlotSchema = z.object({
  id: IdSchema,
  seva_id: IdSchema,
  starts_at: IsoDateTimeSchema,
  capacity: z.number().int().positive(),
  remaining: z.number().int().nonnegative(),
});
export type SevaSlot = z.infer<typeof SevaSlotSchema>;

/** An auspicious window for a Grah Pravesh (mock list in Phase 1, lookup in Phase 6). */
export const MuhuratSchema = z.object({
  id: IdSchema,
  starts_at: IsoDateTimeSchema,
  ends_at: IsoDateTimeSchema,
  is_mock: z.boolean().default(false),
});
export type Muhurat = z.infer<typeof MuhuratSchema>;

export const BookingSchema = z.object({
  id: IdSchema,
  seva_id: IdSchema,
  temple_id: IdSchema,
  kind: z.enum(["seva", "grah_pravesh"]),
  slot_at: IsoDateTimeSchema,
  amount_paise: PaiseSchema,
  devotee_name: z.string().min(1),
  gotra: z.string().optional(),
  /** Grah Pravesh only. */
  address: z.string().optional(),
  pandit_id: IdSchema.optional(),
  created_at: IsoDateTimeSchema,
  payment_status: PaymentStatusSchema,
  /** null until payment_status === "paid" (ritual track starts only after PAID). */
  fulfilment_status: FulfilmentStatusSchema.nullable(),
  /** Fulfilment proof, recorded when the temple marks the ritual completed. */
  proof: z.object({
    verified_at: z.string(),
    pandit_name: z.string().optional(),
    media_url: z.string().optional(),
  }).optional(),
});
export type Booking = z.infer<typeof BookingSchema>;
