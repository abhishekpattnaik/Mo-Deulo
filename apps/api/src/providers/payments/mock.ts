import { randomUUID } from "node:crypto";
import type { PaymentProvider } from "./index.js";

/**
 * Development payments: every payment succeeds and no money moves.
 * Selected with PAYMENT_PROVIDER=mock. Replace with the Razorpay adapter
 * (razorpay.ts) when real payments are built.
 */
export const mockPayments: PaymentProvider = {
  name: "mock",
  async createOrder({ amountPaise }) {
    return { provider: "mock", orderId: `mock_order_${randomUUID()}`, amountPaise, checkout: {} };
  },
  async confirm() {
    return { status: "paid", paymentId: `mock_pay_${randomUUID()}` };
  },
  async verifyWebhook() {
    return null; // the mock has no webhooks
  },
};
