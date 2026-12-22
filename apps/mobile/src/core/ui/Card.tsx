import React from "react";
import { View, type ViewProps } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { Gradient } from "./Gradient";

interface Props extends ViewProps {
  /** `tinted` washes the card in the day's soft accent; `warm` uses a fixed cream wash. */
  variant?: "plain" | "tinted" | "warm";
  flat?: boolean;
}

const R = tokens.radius.card;

export function Card({ style, variant = "plain", flat, children, ...rest }: Props) {
  const { colors, accent } = useTheme();
  const tinted = variant === "tinted";
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: colors.bg_surface,
          borderColor: tinted ? accent.accent_border : colors.border_default,
          borderWidth: 1,
          borderRadius: R,
          padding: tokens.spacing.md,
        },
        !flat && shadow("card"),
        style,
      ]}
    >
      {variant !== "plain" && (
        <Gradient
          fill
          colors={tinted ? [accent.accent_soft_bg, colors.bg_surface] : undefined}
          name="surface_warm"
          style={{ borderRadius: R - 1 }}
        />
      )}
      {children}
    </View>
  );
}
