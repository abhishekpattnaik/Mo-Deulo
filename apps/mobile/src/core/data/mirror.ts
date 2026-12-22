import { API } from "@/config";
import { apiGet, apiPut } from "./client";

interface Options<Body> {
  /** Server path, relative to API.baseUrl. */
  path: string;
  /** True once the phone has something of its own for this dataset (saved, or chosen by the devotee). */
  hasLocal: () => boolean;
  /** What to send. */
  body: () => Body;
  /**
   * Called with the server's copy: as "restore" when the phone has nothing of
   * its own yet (a new install), and as "saved" with the server's answer to
   * each save, for datasets the server merges.
   */
  receive?: (remote: unknown, reason: "restore" | "saved") => void;
}

/**
 * Keeps a phone-first dataset mirrored on the server.
 *
 * The phone's copy is the working copy and always wins: screens read and
 * write it at once, online or not. The mirror sends it to the server after
 * each change and on every sync, so a failed send is simply repeated later.
 * Only when the phone has nothing of its own is the server's copy brought in.
 * Without a configured server every call does nothing.
 */
export function createMirror<Body>({ path, hasLocal, body, receive }: Options<Body>) {
  let sending: Promise<void> | null = null;
  let again = false;

  /** Sends the phone's copy. Calls made while one is in flight are folded into a single follow-up, so the last change wins. */
  function push(): Promise<void> {
    if (!API.enabled || !hasLocal()) return Promise.resolve();
    if (sending) {
      again = true;
      return sending;
    }
    sending = (async () => {
      do {
        again = false;
        try {
          receive?.(await apiPut<unknown>(path, body(), { auth: true }), "saved");
        } catch {
          // offline or refused: the next sync sends it again
        }
      } while (again);
    })().finally(() => { sending = null; });
    return sending;
  }

  /** On start and on return to the app: restore from the server if the phone has nothing, otherwise send the phone's copy. */
  async function sync(): Promise<void> {
    if (!API.enabled) return;
    if (hasLocal()) return push();
    try {
      receive?.(await apiGet<unknown>(path, { auth: true }), "restore");
    } catch {
      // offline: nothing to restore from yet
    }
  }

  return { push, sync };
}
