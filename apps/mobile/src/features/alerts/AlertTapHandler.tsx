import { useRouter } from "expo-router";
import { useEffect } from "react";
import { DARSHAN, ROUTES } from "@/config";
import { templeOf, useTappedAlert } from "./data/device";

/**
 * Opens Darshan on the alert's temple when the devotee taps an alert,
 * whether the app was open, in the background or closed. Draws nothing.
 */
export function AlertTapHandler() {
  const router = useRouter();
  const tapped = useTappedAlert();
  const temple = templeOf(tapped);
  const at = tapped?.notification.date;
  useEffect(() => {
    if (!temple) return;
    router.navigate({ pathname: ROUTES.darshan, params: { [DARSHAN.templeParam]: temple, [DARSHAN.openedAtParam]: String(at) } });
  }, [temple, at, router]);
  return null;
}
