import { env } from "../../config/env.js";

export interface PushMessage { userId: string; token?: string | null; title: string; body: string; deepLink?: string }

/** Push notifications, behind one interface. PUSH_PROVIDER in .env picks the adapter. */
export interface PushProvider {
  readonly name: string;
  send(message: PushMessage): Promise<void>;
}

/** Development: writes the notification to the log instead of sending it. */
const logPush: PushProvider = {
  name: "log",
  async send(message) {
    console.log(`[push:log] to ${message.userId}: ${message.title} | ${message.body}${message.deepLink ? ` | ${message.deepLink}` : ""}`);
  },
};

/**
 * PLACEHOLDER: Firebase Cloud Messaging (roadmap Phase 4).
 * Needs a Firebase project and FCM_SERVICE_ACCOUNT_JSON. Implement `send`
 * with the FCM HTTP v1 API; nothing else changes.
 */
const fcmPush: PushProvider = {
  name: "fcm",
  async send() {
    throw new Error("FCM push is not implemented yet. Set PUSH_PROVIDER=log.");
  },
};

const PROVIDERS: Record<typeof env.PUSH_PROVIDER, PushProvider> = { log: logPush, fcm: fcmPush };
export const push: PushProvider = PROVIDERS[env.PUSH_PROVIDER];
