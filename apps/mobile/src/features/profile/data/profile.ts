import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";
import { BIRTH_PLACES, BIRTH_UTC_OFFSET_MINUTES, PROFILE, STORAGE_KEYS } from "@/config";
import { birthDetails, sankalpPeople } from "@/core/contracts";
import { createStore, useStore } from "@/core/data";

export interface FamilyMember {
  id: string;
  name: string;
  gotra: string;
  rashi: string | null;
  birthday: string;
}

/** Optional details. Stored on this phone only; nothing here is sent to a server yet. */
export interface Profile {
  dob: string;
  birthTime: string;
  /** One of BIRTH_PLACES ids, or empty. */
  birthPlace: string;
  family: FamilyMember[];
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

function commit(next: Profile) {
  store.set(next);
  publish(next);
  AsyncStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(next)).catch(() => {});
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
