import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import type { IconName } from "@/core/feature";
import { useTheme } from "@/core/theme/ThemeProvider";
import { PressableScale } from "./PressableScale";

const SIZE = 40;
const ICON = 20;
const HIT_SLOP = 8;
const DOT = 10;
const DOT_INSET = 8;

/** A small round button with one icon. `label` is read by screen readers. */
export const IconButton = React.memo(function IconButton({ icon, label, onPress, active, dot }: { icon: IconName; label: string; onPress: () => void; active?: boolean; /** A small mark for "something new". */ dot?: boolean }) {
  const { colors, accent } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active }}
      hitSlop={HIT_SLOP}
      style={{
        width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: "center", justifyContent: "center",
        backgroundColor: active ? accent.accent_soft_bg : colors.bg_surface,
        borderWidth: 1, borderColor: active ? accent.accent_border : colors.border_parchment,
      }}
    >
      <Ionicons name={icon} size={ICON} color={active ? accent.accent_primary : tokens.colors.text_primary} />
      {dot ? (
        <View style={{ position: "absolute", top: DOT_INSET, right: DOT_INSET, width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: tokens.colors.verified, borderWidth: 1.5, borderColor: colors.bg_surface }} />
      ) : null}
    </PressableScale>
  );
});
