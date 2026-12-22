/**
 * Where the sign-in session is kept on the phone: the system keychain (iOS)
 * or keystore (Android), through expo-secure-store, and never plain app
 * storage. A session saved by an earlier build in plain storage is moved
 * across once and removed from there.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { STORAGE_KEYS } from "@/config";

// Readable after the first unlock, so a refresh in the background still works, and never copied to another device.
const OPTIONS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

let available: Promise<boolean> | null = null;
/** False only where the platform has no secure store (the web preview): there the session falls back to plain storage. */
const secure = () => (available ??= SecureStore.isAvailableAsync().catch(() => false));

export async function readSession(): Promise<string | null> {
  if (!(await secure())) return AsyncStorage.getItem(STORAGE_KEYS.session);
  const saved = await SecureStore.getItemAsync(STORAGE_KEYS.session, OPTIONS).catch(() => null);
  if (saved) return saved;
  // One-time move from where earlier builds kept it.
  const old = await AsyncStorage.getItem(STORAGE_KEYS.session).catch(() => null);
  if (!old) return null;
  await SecureStore.setItemAsync(STORAGE_KEYS.session, old, OPTIONS).catch(() => {});
  await AsyncStorage.removeItem(STORAGE_KEYS.session).catch(() => {});
  return old;
}

export async function writeSession(value: string): Promise<void> {
  if (await secure()) await SecureStore.setItemAsync(STORAGE_KEYS.session, value, OPTIONS).catch(() => {});
  else await AsyncStorage.setItem(STORAGE_KEYS.session, value).catch(() => {});
}
