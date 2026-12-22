import React from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { usePrefs } from "@/state/prefs";
import { useTheme } from "@/theme/ThemeProvider";
import { textStyle } from "@/theme/typography";
import { AppText } from "./AppText";

export function Field({ label, error, style, ...rest }: TextInputProps & { label: string; error?: string }) {
  const { locale } = usePrefs();
  const { colors } = useTheme();
  return (
    <View style={{ gap: tokens.spacing.xs }}>
      <AppText variant="caption" tone="secondary">{label}</AppText>
      <TextInput
        {...rest}
        accessibilityLabel={label}
        placeholderTextColor={colors.text_muted}
        style={[
          textStyle("body", locale),
          {
            minHeight: 48, borderWidth: 1, borderRadius: tokens.radius.button,
            borderColor: error ? colors.status_error : colors.border_default,
            backgroundColor: colors.bg_surface, color: colors.text_primary,
            paddingHorizontal: tokens.spacing.md - 4, paddingVertical: tokens.spacing.sm,
          },
          style,
        ]}
      />
      {!!error && <AppText variant="caption" style={{ color: colors.status_error }}>{error}</AppText>}
    </View>
  );
}
