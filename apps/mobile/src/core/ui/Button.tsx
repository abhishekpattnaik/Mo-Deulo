import React from "react";
import { ActivityIndicator } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText } from "./AppText";
import { Gradient } from "./Gradient";
import { PressableScale } from "./PressableScale";

interface Props {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  disabled?: boolean;
  loading?: boolean;
}

const HEIGHT = 52;
const DISABLED_OPACITY = 0.45;
const R = tokens.radius.button;

/** Uses the current accent, so inside <ThemeScope freezeTheme> it is automatically neutral. */
export const Button = React.memo(function Button({ label, onPress, variant = "primary", disabled, loading }: Props) {
  const { colors, accent } = useTheme();
  const primary = variant === "primary";
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={[
        {
          minHeight: HEIGHT, borderRadius: R, borderWidth: primary ? 0 : 1,
          paddingHorizontal: tokens.spacing.md, paddingVertical: tokens.spacing.sm,
          flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tokens.spacing.sm,
          backgroundColor: primary ? accent.accent_primary : colors.bg_surface,
          borderColor: colors.border_default,
          opacity: disabled ? DISABLED_OPACITY : 1,
        },
        primary && !disabled && shadow("card"),
      ]}
    >
      {/* A fixed light-to-dark sheen gives depth without adding any tinted colour. */}
      {primary && <Gradient fill name="sheen" direction="vertical" style={{ borderRadius: R }} />}
      {loading && <ActivityIndicator color={primary ? accent.on_accent_text : colors.text_primary} />}
      <AppText variant="title_md" tone={primary ? "onAccent" : "primary"} style={{ textAlign: "center", flexShrink: 1 }}>
        {label}
      </AppText>
    </PressableScale>
  );
});
