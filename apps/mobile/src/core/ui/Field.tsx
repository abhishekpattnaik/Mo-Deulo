import React from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { textStyle } from "@/core/theme/typography";
import { AppText } from "./AppText";

const MIN_HEIGHT = 48;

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
            minHeight: MIN_HEIGHT, borderWidth: 1, borderRadius: tokens.radius.button,
            borderColor: error ? colors.status_error : colors.border_default,
            backgroundColor: colors.bg_surface, color: colors.text_primary,
            paddingHorizontal: tokens.spacing.md - tokens.spacing.xs, paddingVertical: tokens.spacing.sm,
          },
          style,
        ]}
      />
      {!!error && <AppText variant="caption" tone="error">{error}</AppText>}
    </View>
  );
}
