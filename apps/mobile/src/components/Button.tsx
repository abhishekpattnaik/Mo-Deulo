import React from "react";
import { ActivityIndicator } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { useTheme } from "@/theme/ThemeProvider";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

interface Props {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  disabled?: boolean;
  loading?: boolean;
}

/** Uses the current accent, so inside <ThemeScope freezeTheme> it is automatically neutral. */
export function Button({ label, onPress, variant = "primary", disabled, loading }: Props) {
  const { colors, accent } = useTheme();
  const primary = variant === "primary";
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={{
        minHeight: 52, borderRadius: tokens.radius.button, borderWidth: 1,
        paddingHorizontal: tokens.spacing.md, paddingVertical: tokens.spacing.sm,
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tokens.spacing.sm,
        backgroundColor: primary ? accent.accent_primary : colors.bg_surface,
        borderColor: primary ? accent.accent_primary : colors.border_default,
        opacity: disabled ? 0.45 : 1,
      }}
    >
      {loading && <ActivityIndicator color={primary ? accent.on_accent_text : colors.text_primary} />}
      <AppText variant="title_md" tone={primary ? "onAccent" : "primary"} style={{ textAlign: "center", flexShrink: 1 }}>
        {label}
      </AppText>
    </PressableScale>
  );
}
