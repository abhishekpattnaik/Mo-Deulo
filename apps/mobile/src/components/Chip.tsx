import React from "react";
import type { Locale } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { useTheme } from "@/theme/ThemeProvider";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

export function Chip({ label, selected, onPress, script }: { label: string; selected: boolean; onPress: () => void; script?: Locale }) {
  const { colors, accent } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={6}
      style={{
        minHeight: 36, justifyContent: "center",
        paddingHorizontal: tokens.spacing.md - 2, borderRadius: tokens.radius.pill, borderWidth: 1,
        backgroundColor: selected ? accent.accent_primary : colors.bg_surface,
        borderColor: selected ? accent.accent_primary : colors.border_default,
      }}
    >
      <AppText variant="caption" script={script} tone={selected ? "onAccent" : "secondary"}>{label}</AppText>
    </PressableScale>
  );
}
