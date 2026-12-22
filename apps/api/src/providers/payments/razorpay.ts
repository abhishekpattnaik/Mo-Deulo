import { AppError } from "../../core/errors.js";
import type { PaymentProvider } from "./index.js";

/**
 * PLACEHOLDER: real payments are not implemented yet.
 *
 * To implement (roadmap Phase 3), fill in the three methods below. Nothing
 * else in the API needs to change, because bookings talk to PaymentProvider.
 *
 *   createOrder   Create a Razorpay order server-side for amountPaise, with
 *                 the booking id as the receipt. Return its id and the key id
 *                 the mobile checkout needs. Uses RAZORPAY_KEY_ID / _SECRET.
 *   confirm       Verify the payment signature the client sends back
 *                 (order id + payment id, HMAC with the key secret).
 *   verifyWebhook Verify the X-Razorpay-Signature header against the raw body
 *                 with RAZORPAY_WEBHOOK_SECRET, then map the event to
 *                 { orderId, result }. The webhook route is already wired
 *                 and idempotent (see modules/bookings/routes.ts).
 *
 * Also needed then: refunds, the late-debit path (payment arriving after the
 * hold expired becomes REFUND_PENDING), and the reconciliation ledger.
 */
const notImplemented = () => new AppError(501, "PAYMENTS_NOT_IMPLEMENTED", "Razorpay payments are not implemented yet. Set PAYMENT_PROVIDER=mock.");

export const razorpayPayments: PaymentProvider = {
  name: "razorpay",
  async createOrder() { throw notImplemented(); },
  async confirm() { throw notImplemented(); },
  async verifyWebhook() { throw notImplemented(); },
};
