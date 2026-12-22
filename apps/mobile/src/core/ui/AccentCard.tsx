import React from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { Gradient } from "./Gradient";

const R = tokens.radius.card;
const BAR = 5;

/**
 * A card with a saffron bar down its left edge, for the one card on a screen
 * that is about the devotee themselves or about today. The bar is the fixed
 * brand gradient from the tokens, not the lucky tint.
 */
export function AccentCard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View style={[{ borderRadius: R, backgroundColor: colors.bg_surface, borderWidth: 1, borderColor: colors.border_parchment }, shadow("card")]}>
      <View style={{ borderRadius: R - 1, overflow: "hidden", flexDirection: "row" }}>
        <Gradient name="saffron_cta" direction="vertical" style={{ width: BAR }} />
        <View style={[{ flex: 1, padding: tokens.spacing.md }, style]}>{children}</View>
      </View>
    </View>
  );
}
