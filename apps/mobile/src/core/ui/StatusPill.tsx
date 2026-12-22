import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "./AppText";

export type StatusTone = "success" | "warning" | "error" | "neutral";

const C = tokens.colors;
const TONES: Record<StatusTone, { bg: string; fg: string }> = {
  success: { bg: C.status_success_soft, fg: C.status_success },
  warning: { bg: C.status_warning_soft, fg: C.status_warning },
  error: { bg: C.status_error_soft, fg: C.status_error },
  neutral: { bg: C.bg_subtle, fg: C.text_secondary },
};

/** Status label. Fixed status colours, never the lucky accent. */
export const StatusPill = React.memo(function StatusPill({ label, tone }: { label: string; tone: StatusTone }) {
  const c = TONES[tone];
  return (
    <View style={{
      alignSelf: "flex-start", backgroundColor: c.bg, borderRadius: tokens.radius.pill,
      paddingHorizontal: tokens.spacing.sm, paddingVertical: tokens.spacing.xxs,
    }}>
      <AppText variant="caption" style={{ color: c.fg }}>{label}</AppText>
    </View>
  );
});
