import React from "react";
import { Text, type TextProps } from "react-native";
import type { Locale } from "@modeula/shared-types";
import { usePrefs } from "@/state/prefs";
import { useTheme } from "@/theme/ThemeProvider";
import { textStyle, type TextVariant } from "@/theme/typography";

interface Props extends TextProps {
  variant?: TextVariant;
  tone?: "primary" | "secondary" | "muted" | "accent" | "onAccent";
  /** Force a script's font (e.g. a language name shown in its own script). */
  script?: Locale;
}

export function AppText({ variant = "body", tone = "primary", script, style, ...rest }: Props) {
  const { locale } = usePrefs();
  const { colors, accent } = useTheme();
  const color =
    tone === "accent" ? accent.accent_primary
    : tone === "onAccent" ? accent.on_accent_text
    : tone === "secondary" ? colors.text_secondary
    : tone === "muted" ? colors.text_muted
    : colors.text_primary;
  return <Text {...rest} style={[textStyle(variant, script ?? locale), { color }, style]} />;
}
