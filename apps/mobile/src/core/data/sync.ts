import AsyncStorage from "@react-native-async-storage/async-storage";
import type { z } from "zod";
import { API, STORAGE_KEYS } from "@/config";
import { apiGet, dropNulls } from "./client";
import { createStore, type Store } from "./store";

/** Whether the last attempt to reach the server worked. Shown in Settings. */
export type ConnectionState = "sample" | "connecting" | "online" | "offline";
export const connection: Store<ConnectionState> = createStore<ConnectionState>(API.enabled ? "connecting" : "sample");

interface Options<T> {
  /** Name used for the saved copy on the device. */
  name: string;
  store: Store<T>;
  /** Server path, or several whose results are merged by `combine`. */
  paths: string[];
  schema: z.ZodType<T>;
  /** Send the devotee's sign-in, for data that depends on who is asking (e.g. what they follow). */
  auth?: boolean;
  /** Builds the dataset from the responses (default: the first response). */
  combine?: (responses: unknown[], current: T) => unknown;
}

const cacheKey = (name: string) => `${STORAGE_KEYS.cachePrefix}${name}`;

/**
 * Offline-first refresh of one dataset:
 *   1. the store starts with bundled sample data, so screens render at once;
 *   2. a copy saved on the device replaces it if there is one;
 *   3. fresh data from the server replaces that, and is saved for next time.
 * If the server cannot be reached the saved or bundled data simply stays.
 * Data that does not match its schema is ignored, never shown.
 */
export async function syncDataset<T>({ name, store, paths, schema, combine, auth }: Options<T>): Promise<void> {
  if (!API.enabled) return;
  try {
    const raw = await AsyncStorage.getItem(cacheKey(name));
    const cached = raw ? schema.safeParse(JSON.parse(raw)) : null;
    if (cached?.success) store.set(cached.data);
  } catch {
    // no usable saved copy
  }
  try {
    const responses = await Promise.all(paths.map((p) => apiGet<unknown>(p, { auth })));
    const combined = combine ? combine(responses.map(dropNulls), store.get()) : dropNulls(responses[0]);
    const parsed = schema.safeParse(combined);
    if (!parsed.success) return;
    store.set(parsed.data);
    connection.set("online");
    AsyncStorage.setItem(cacheKey(name), JSON.stringify(parsed.data)).catch(() => {});
  } catch {
    connection.set("offline");
  }
}
