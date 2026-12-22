import * as Haptics from "expo-haptics";
import { FEEDBACK } from "@/config";

/**
 * A light tap under the finger, for a like, a save, a follow or a change of
 * tab. A device without a haptic engine simply does nothing.
 */
export function tap(): void {
  if (!FEEDBACK.haptics) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
