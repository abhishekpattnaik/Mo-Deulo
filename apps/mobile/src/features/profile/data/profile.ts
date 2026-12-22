import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";
import { BIRTH_PLACES, BIRTH_UTC_OFFSET_MINUTES, ENDPOINTS, PROFILE, STORAGE_KEYS } from "@/config";
import { birthDetails, sankalpPeople } from "@/core/contracts";
import { apiDelete, createMirror, createStore, useStore } from "@/core/data";

export interface FamilyMember {
  id: string;
  name: string;
  gotra: string;
  rashi: string | null;
  birthday: string;
}

/**
 * Optional details. Always kept on this phone. They are also stored on the
 * server only if the devotee switches that on: `server` records the choice.
 *   "off"      phone only (the default)
 *   "on"       the devotee agreed; the phone's copy is mirrored on the server
 *   "erasing"  the devotee withdrew; the server copy is still to be erased
 */
export interface Profile {
  dob: string;
  birthTime: string;
  /** One of BIRTH_PLACES ids, or empty. */
  birthPlace: string;
  family: FamilyMember[];
  server?: "off" | "on" | "erasing";
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const EMPTY: Profile = { dob: "", birthTime: "", birthPlace: "", family: [] };
const store = createStore<Profile>(EMPTY);
let loaded = false;

/** Tell other features what they need, through contracts, without them importing this one. */
function publish(profile: Profile) {
  sankalpPeople.set(profile.family.map((m) => ({ id: m.id, name: m.name, ...(m.gotra ? { gotra: m.gotra } : {}) })));
  // A Kundli needs a real date, a real time and a place with coordinates.
  const place = BIRTH_PLACES.find((p) => p.id === profile.birthPlace);
  const valid = DATE.test(profile.dob) && !Number.isNaN(Date.parse(profile.dob)) && TIME.test(profile.birthTime) && place !== undefined;
  birthDetails.set(valid
    ? { complete: true, request: { date: profile.dob, time: profile.birthTime, lat: place.lat, lng: place.lng, utc_offset_minutes: BIRTH_UTC_OFFSET_MINUTES } }
    : { complete: false });
}

const validDate = (value: string) => DATE.test(value) && !Number.isNaN(Date.parse(value));

function persist(next: Profile) {
  store.set(next);
  publish(next);
  AsyncStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(next)).catch(() => {});
}

/** What the server stores: only values that are complete and valid, and always with the consent flag. */
function toServer(profile: Profile) {
  return {
    consent: true,
    ...(validDate(profile.dob) ? { dob: profile.dob } : {}),
    ...(TIME.test(profile.birthTime) ? { birth_time: profile.birthTime } : {}),
    ...(profile.birthPlace ? { birth_place: profile.birthPlace } : {}),
    family: profile.family.filter((m) => m.name.trim()).map((m) => ({
      id: m.id, name: m.name.trim(),
      ...(m.gotra.trim() ? { gotra: m.gotra.trim() } : {}),
      ...(m.rashi ? { rashi: m.rashi } : {}),
      ...(validDate(m.birthday) ? { birthday: m.birthday } : {}),
    })),
  };
}

interface ServerProfile { dob?: string | null; birth_time?: string | null; birth_place?: string | null; family?: { id: string; name: string; gotra?: string | null; rashi?: string | null; birthday?: string | null }[] }

const mirror = createMirror({
  path: ENDPOINTS.myProfile,
  hasLocal: () => store.get().server === "on",
  body: () => toServer(store.get()),
  receive(remote, reason) {
    // A profile found on the server when this phone has none: the devotee agreed to store it on an earlier install.
    const saved = (remote as { profile?: ServerProfile | null } | null)?.profile;
    if (reason !== "restore" || !saved || store.get().server === "erasing") return;
    persist({
      dob: saved.dob ?? "", birthTime: saved.birth_time ?? "", birthPlace: saved.birth_place ?? "", server: "on",
      family: (saved.family ?? []).slice(0, PROFILE.maxFamilyMembers).map((m) => ({ id: m.id, name: m.name, gotra: m.gotra ?? "", rashi: m.rashi ?? null, birthday: m.birthday ?? "" })),
    });
  },
});

function commit(next: Profile) {
  persist(next);
  void mirror.push();
}

/** Erases the server's copy after the devotee withdraws. Repeated on each sync until it has worked. */
async function eraseOnServer() {
  try {
    await apiDelete(ENDPOINTS.myProfile, { auth: true });
    if (store.get().server === "erasing") persist({ ...store.get(), server: "off" });
  } catch {
    // offline: tried again on the next sync
  }
}

/** Turns storing the profile on the server on or off. Off erases what the server holds; the phone's copy stays. */
export function setServerStorage(on: boolean) {
  if (on) return commit({ ...store.get(), server: "on" });
  persist({ ...store.get(), server: "erasing" });
  void eraseOnServer();
}

/** Called by the shell on start and on return to the app. */
export async function syncProfile() {
  await loadProfile();
  if (store.get().server === "erasing") return eraseOnServer();
  await mirror.sync();
}

/** Reads the saved profile once. Safe to call from several places. */
export async function loadProfile() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.profile);
    if (raw) {
      const saved = { ...EMPTY, ...(JSON.parse(raw) as Partial<Profile>) };
      const next = { ...saved, family: (saved.family ?? []).slice(0, PROFILE.maxFamilyMembers) };
      store.set(next);
      publish(next);
    }
  } catch {
    // unreadable storage: start empty
  }
}

export function useProfile() {
  useEffect(() => { void loadProfile(); }, []);
  return useStore(store);
}

export const updateBirth = (patch: Partial<Pick<Profile, "dob" | "birthTime" | "birthPlace">>) => commit({ ...store.get(), ...patch });

/** Adds or replaces a family member. Returns false when the vault is full. */
export function saveMember(member: FamilyMember): boolean {
  const profile = store.get();
  const exists = profile.family.some((m) => m.id === member.id);
  if (!exists && profile.family.length >= PROFILE.maxFamilyMembers) return false;
  commit({ ...profile, family: exists ? profile.family.map((m) => (m.id === member.id ? member : m)) : [...profile.family, member] });
  return true;
}

export const removeMember = (id: string) => commit({ ...store.get(), family: store.get().family.filter((m) => m.id !== id) });
