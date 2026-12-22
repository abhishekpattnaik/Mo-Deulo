import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "./AppText";

export type StatusTone = "success" | "warning" | "error" | "neutral";

const TONES: Record<StatusTone, { bg: string; fg: string }> = {
  success: { bg: "#DCFCE7", fg: tokens.colors.status_success },
  warning: { bg: "#FEF3C7", fg: tokens.colors.status_warning },
  error: { bg: "#FEE2E2", fg: tokens.colors.status_error },
  neutral: { bg: tokens.colors.bg_subtle, fg: tokens.colors.text_secondary },
};

/** Booking status label. Fixed status colours, never the lucky accent. */
export function StatusPill({ label, tone }: { label: string; tone: StatusTone }) {
  const c = TONES[tone];
  return (
    <View style={{ alignSelf: "flex-start", backgroundColor: c.bg, borderRadius: tokens.radius.pill, paddingHorizontal: tokens.spacing.sm, paddingVertical: 2 }}>
      <AppText variant="caption" style={{ color: c.fg }}>{label}</AppText>
    </View>
  );
}
