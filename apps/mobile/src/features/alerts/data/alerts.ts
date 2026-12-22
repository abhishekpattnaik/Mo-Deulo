/**
 * Temple alert choices. They are kept on the phone and, when a server is
 * configured, sent to it so the alerts can be planned there. Nothing is sent
 * until the devotee has changed a choice on the Alerts screen.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";
import { UpcomingAlertSchema, type Locale, type UpcomingAlert } from "@modeula/shared-types";
import { ALERTS, API, ENDPOINTS, STORAGE_KEYS } from "@/config";
import { onFollowsChanged } from "@/core/catalog";
import { apiGet, apiPut, createStore, useStore } from "@/core/data";
import i18n from "@/core/i18n";
import { notificationsAllowed, setLocalAlerts } from "./device";

/** Which temples the alerts are for is not kept here: it is simply the temples the devotee follows. */
export interface AlertPrefs { enabled: boolean; leadMinutes: number; quiet: boolean }
const DEFAULT: AlertPrefs = { enabled: ALERTS.defaultEnabled, leadMinutes: ALERTS.defaultLeadMinutes, quiet: true };

/** Whether the choices on the phone have reached the server. */
export type SaveState = "idle" | "saving" | "saved" | "failed";

const prefsStore = createStore<AlertPrefs>(DEFAULT);
const upcomingStore = createStore<UpcomingAlert[]>([]);
const saveStore = createStore<SaveState>("idle");
/** False when alerts are on but the phone does not allow notifications. */
const allowedStore = createStore(true);

export const useAlertPrefs = () => useStore(prefsStore);
export const useUpcomingAlerts = () => useStore(upcomingStore);
export const useAlertSaveState = () => useStore(saveStore);
export const useAlertsAllowed = () => useStore(allowedStore);

/** True once the devotee has changed a choice on this phone: only then is anything sent. */
let chosen = false;
let cityId: string | null = null;
let loading: Promise<void> | null = null;

const load = () =>
  (loading ??= AsyncStorage.getItem(STORAGE_KEYS.alerts)
    .then((raw) => {
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<AlertPrefs>;
      prefsStore.set({ enabled: saved.enabled ?? DEFAULT.enabled, leadMinutes: saved.leadMinutes ?? DEFAULT.leadMinutes, quiet: saved.quiet ?? DEFAULT.quiet });
      chosen = true;
    })
    .catch(() => {}));

const clock = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

/** What the server needs to plan the alerts. The temples come from the devotee's follows, which the server already has. */
function request() {
  const prefs = prefsStore.get();
  return {
    enabled: prefs.enabled,
    lead_minutes: prefs.leadMinutes,
    quiet_start: prefs.quiet ? clock(ALERTS.quietStartHour) : null,
    quiet_end: prefs.quiet ? clock(ALERTS.quietEndHour) : null,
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
        const plan = parsed.success ? parsed.data.upcoming : [];
        upcomingStore.set(plan);
        saveStore.set("saved");
        // The plan is set on this phone as local notifications, replacing any set before.
        allowedStore.set(await setLocalAlerts(plan));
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
  // Turning alerts on is the moment to ask the phone's permission to show them.
  if (patch.enabled) allowedStore.set(await notificationsAllowed(true));
  prefsStore.set(next);
  chosen = true;
  AsyncStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(next)).catch(() => {});
  void push();
}

interface SavedPrefs { enabled: boolean; lead_minutes: number; quiet_start: string | null }

/** On a phone with no choices of its own (a new install), brings back the ones saved on the server. */
async function restore() {
  if (!API.enabled || chosen) return;
  try {
    const { prefs } = await apiGet<{ prefs: SavedPrefs | null }>(ENDPOINTS.alertPrefs, { auth: true });
    if (!prefs || chosen) return;
    const next: AlertPrefs = { enabled: prefs.enabled, leadMinutes: prefs.lead_minutes, quiet: prefs.quiet_start !== null };
    prefsStore.set(next);
    chosen = true;
    AsyncStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(next)).catch(() => {});
  } catch {
    // offline: nothing to restore from yet
  }
}

/** Called by the shell on start, on city change and on return to the app. */
export async function syncAlerts(context: { cityId: string }) {
  cityId = context.cityId;
  await load();
  await restore();
  await push();
}

// Following or unfollowing a temple changes which alerts are planned, so the plan is fetched again.
onFollowsChanged(() => { if (cityId) void push(); });

// The alert is written in the devotee's language, so a language change is sent too.
i18n.on("languageChanged", () => { if (cityId) void push(); });
