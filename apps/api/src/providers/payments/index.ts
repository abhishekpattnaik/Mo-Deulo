import { env } from "../../config/env.js";
import { mockPayments } from "./mock.js";
import { razorpayPayments } from "./razorpay.js";

export interface PaymentOrder {
  provider: string;
  orderId: string;
  amountPaise: number;
  /** Whatever the client needs to open the provider's checkout. Empty for the mock. */
  checkout: Record<string, unknown>;
}

export interface PaymentResult {
  status: "paid" | "failed";
  paymentId: string;
}

/**
 * The payment gateway, behind one interface. Booking logic never names a
 * provider: PAYMENT_PROVIDER in .env picks the adapter.
 */
export interface PaymentProvider {
  readonly name: string;
  /** Server-side order creation, before the devotee pays. */
  createOrder(input: { bookingId: string; amountPaise: number }): Promise<PaymentOrder>;
  /** Confirms a payment the client reports as complete. */
  confirm(input: { orderId: string; payload?: unknown }): Promise<PaymentResult>;
  /** Verifies and decodes a gateway webhook. Returns null when the signature is wrong. */
  verifyWebhook(input: { headers: Record<string, unknown>; rawBody: string }): Promise<{ orderId: string; result: PaymentResult } | null>;
}

const PROVIDERS: Record<typeof env.PAYMENT_PROVIDER, PaymentProvider> = {
  mock: mockPayments,
  razorpay: razorpayPayments,
};

export const payments: PaymentProvider = PROVIDERS[env.PAYMENT_PROVIDER];
