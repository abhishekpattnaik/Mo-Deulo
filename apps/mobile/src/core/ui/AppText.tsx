import React from "react";
import { Text, type TextProps } from "react-native";
import type { Locale } from "@modeula/shared-types";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { textStyle, type TextVariant } from "@/core/theme/typography";

export type TextTone =
  | "primary" | "secondary" | "muted" | "accent" | "onAccent" | "onDark" | "onDarkMuted" | "error" | "success" | "warning";

interface Props extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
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
    : tone === "onDark" ? colors.on_dark
    : tone === "onDarkMuted" ? colors.on_dark_muted
    : tone === "error" ? colors.status_error
    : tone === "success" ? colors.status_success
    : tone === "warning" ? colors.status_warning
    : colors.text_primary;
  return <Text {...rest} style={[textStyle(variant, script ?? locale), { color }, style]} />;
}
