import { Share } from "react-native";
import { APP } from "@/config";

/**
 * Opens the phone's share sheet (which includes WhatsApp) with a short text
 * card. The official footer is always appended.
 */
export async function shareCard(title: string, lines: string[]): Promise<void> {
  const message = [title, ...lines.filter(Boolean), "", APP.shareFooter].join("\n");
  try {
    await Share.share({ message });
  } catch {
    // the devotee dismissed the sheet, or sharing is unavailable: nothing to do
  }
}
