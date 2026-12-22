/**
 * Temple alert choices. They are kept on the phone and, when a server is
 * configured, sent to it so the alerts can be planned there. Nothing is sent
 * until the devotee has changed a choice on the Alerts screen.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";
import { UpcomingAlertSchema, type Locale, type UpcomingAlert } from "@modeula/shared-types";
import { ALERTS, API, ENDPOINTS, STORAGE_KEYS } from "@/config";
import { templeById, templeForCity } from "@/core/catalog";
import { apiPut, createStore, useStore } from "@/core/data";
import i18n from "@/core/i18n";

export interface AlertPrefs { enabled: boolean; follows: string[]; leadMinutes: number; quiet: boolean }
const DEFAULT: AlertPrefs = { enabled: ALERTS.defaultEnabled, follows: [], leadMinutes: ALERTS.defaultLeadMinutes, quiet: true };

/** Whether the choices on the phone have reached the server. */
export type SaveState = "idle" | "saving" | "saved" | "failed";

const prefsStore = createStore<AlertPrefs>(DEFAULT);
const upcomingStore = createStore<UpcomingAlert[]>([]);
const saveStore = createStore<SaveState>("idle");

export const useAlertPrefs = () => useStore(prefsStore);
export const useUpcomingAlerts = () => useStore(upcomingStore);
export const useAlertSaveState = () => useStore(saveStore);

/** True once the devotee has changed a choice on this phone: only then is anything sent. */
let chosen = false;
let cityId: string | null = null;
let loading: Promise<void> | null = null;

const load = () =>
  (loading ??= AsyncStorage.getItem(STORAGE_KEYS.alerts)
    .then((raw) => {
      if (!raw) return;
      prefsStore.set({ ...DEFAULT, ...(JSON.parse(raw) as Partial<AlertPrefs>) });
      chosen = true;
    })
    .catch(() => {}));

const clock = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

/** What the server needs to plan the alerts. When alerts are off, no temples are sent. */
function request() {
  const prefs = prefsStore.get();
  const nearest = templeForCity(cityId).id;
  const follows = prefs.follows.filter((id) => id !== nearest && templeById(id)).slice(0, ALERTS.maxFollowedTemples);
  return {
    enabled: prefs.enabled,
    lead_minutes: prefs.leadMinutes,
    quiet_start: prefs.quiet ? clock(ALERTS.quietStartHour) : null,
    quiet_end: prefs.quiet ? clock(ALERTS.quietEndHour) : null,
    temple_ids: prefs.enabled ? [nearest, ...follows] : [],
    locale: i18n.language as Locale,
    utc_offset_minutes: -new Date().getTimezoneOffset(),
  };
}

const Response = z.object({ upcoming: z.array(UpcomingAlertSchema) });

let sending: Promise<void> | null = null;
let again = false;

/** Sends the current choices. Calls made while one is in flight are folded into a single follow-up, so the last choice always wins. */
function push(): Promise<void> {
  if (!API.enabled || !chosen) return Promise.resolve();
  if (sending) {
    again = true;
    return sending;
  }
  sending = (async () => {
    do {
      again = false;
      saveStore.set("saving");
      try {
        const parsed = Response.safeParse(await apiPut<unknown>(ENDPOINTS.alertPrefs, request(), { auth: true }));
        upcomingStore.set(parsed.success ? parsed.data.upcoming : []);
        saveStore.set("saved");
      } catch {
        saveStore.set("failed"); // sent again on the next sync
      }
    } while (again);
  })().finally(() => { sending = null; });
  return sending;
}

/** Changes a choice: saved on the phone at once, then sent to the server. */
export async function updateAlertPrefs(patch: Partial<AlertPrefs>) {
  await load();
  const next = { ...prefsStore.get(), ...patch };
  prefsStore.set(next);
  chosen = true;
  AsyncStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(next)).catch(() => {});
  void push();
}

/** Called by the shell on start, on city change and on return to the app. */
export async function syncAlerts(context: { cityId: string }) {
  cityId = context.cityId;
  await load();
  await push();
}

// The alert is written in the devotee's language, so a language change is sent too.
i18n.on("languageChanged", () => { if (cityId) void push(); });
