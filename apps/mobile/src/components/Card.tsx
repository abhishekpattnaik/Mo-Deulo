import React from "react";
import { View, type ViewProps } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { useTheme } from "@/theme/ThemeProvider";

export function Card({ style, tinted, ...rest }: ViewProps & { tinted?: boolean }) {
  const { colors, accent } = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: tinted ? accent.accent_soft_bg : colors.bg_surface,
          borderColor: tinted ? accent.accent_border : colors.border_default,
          borderWidth: 1,
          borderRadius: tokens.radius.card,
          padding: tokens.spacing.md,
        },
        style,
      ]}
    />
  );
}
