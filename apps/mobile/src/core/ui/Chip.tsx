import React from "react";
import type { Locale } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  script?: Locale;
  /** For chips placed on a dark or gradient background. */
  onDark?: boolean;
}

const MIN_HEIGHT = 36;
const HIT_SLOP = 6;

export const Chip = React.memo(function Chip({ label, selected, onPress, script, onDark }: Props) {
  const { colors, accent } = useTheme();
  const bg = onDark
    ? (selected ? colors.on_dark : colors.glass_on_dark)
    : (selected ? accent.accent_primary : colors.bg_surface);
  const border = onDark
    ? (selected ? colors.on_dark : colors.glass_on_dark_border)
    : (selected ? accent.accent_primary : colors.border_default);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={HIT_SLOP}
      style={{
        minHeight: MIN_HEIGHT, justifyContent: "center",
        paddingHorizontal: tokens.spacing.md - tokens.spacing.xxs, borderRadius: tokens.radius.pill, borderWidth: 1,
        backgroundColor: bg, borderColor: border,
      }}
    >
      <AppText
        variant="caption"
        script={script}
        tone={onDark ? (selected ? "primary" : "onDark") : (selected ? "onAccent" : "secondary")}
      >
        {label}
      </AppText>
    </PressableScale>
  );
});
