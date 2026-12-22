/**
 * Showing the planned alerts on this phone. The server plans them; the phone
 * sets each one as a local notification for its due time, so they appear
 * without a push service. They are set again whenever the plan changes.
 */
import * as Notifications from "expo-notifications";
import type { UpcomingAlert } from "@modeula/shared-types";
import { ALERTS } from "@/config";

// An alert that comes due while the app is open is still shown as a banner.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Whether this phone will show notifications. Asks the devotee the first time, when `ask` is set. */
export async function notificationsAllowed(ask: boolean): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!ask || !current.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/**
 * Replaces the alerts set on this phone with the given plan. With an empty
 * plan (alerts turned off) it simply clears them. Returns false when the
 * phone does not allow notifications.
 */
export async function setLocalAlerts(plan: UpcomingAlert[]): Promise<boolean> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (plan.length === 0) return true;
    if (!(await notificationsAllowed(false))) return false;
    const now = Date.now();
    for (const alert of plan) {
      const due = Date.parse(alert.send_at);
      if (!alert.text || due <= now) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: alert.text.title, body: alert.text.body, data: { [ALERTS.templeDataKey]: alert.temple_id } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(due) },
      });
    }
    return true;
  } catch {
    return false;
  }
}

/** The temple an alert was about, read from a tapped notification. */
export const templeOf = (response: Notifications.NotificationResponse | null | undefined): string | undefined => {
  const temple = response?.notification.request.content.data?.[ALERTS.templeDataKey];
  return typeof temple === "string" ? temple : undefined;
};

export const useTappedAlert = Notifications.useLastNotificationResponse;
