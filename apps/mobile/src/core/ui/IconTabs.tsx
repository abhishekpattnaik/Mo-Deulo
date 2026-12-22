import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { tokens } from "@modeula/ui-tokens";
import { MOTION } from "@/config";
import type { IconName } from "@/core/feature";
import { tap } from "@/core/haptics";
import { useTheme } from "@/core/theme/ThemeProvider";
import { PressableScale } from "./PressableScale";

const HEIGHT = 46;
const ICON = 22;
const LINE = 2;

interface Props<K extends string> {
  options: { key: K; icon: IconName; iconActive: IconName; label: string }[];
  value: K;
  onChange: (key: K) => void;
}

/** A bar of icon tabs with a line that slides under the chosen one, as on a profile. `label` is read by screen readers. */
export function IconTabs<K extends string>({ options, value, onChange }: Props<K>) {
  const { colors, accent } = useTheme();
  const [width, setWidth] = useState(0);
  const share = options.length ? width / options.length : 0;
  const index = Math.max(0, options.findIndex((o) => o.key === value));
  const position = useSharedValue(index);
  useEffect(() => { position.value = withSpring(index, MOTION.spring); }, [index, position]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: position.value * share }] }));
  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flexDirection: "row", borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border_parchment, backgroundColor: colors.bg_surface }}
    >
      {options.map((o) => {
        const on = o.key === value;
        return (
          <PressableScale
            key={o.key}
            onPress={() => { if (!on) { tap(); onChange(o.key); } }}
            accessibilityRole="tab" accessibilityLabel={o.label} accessibilityState={{ selected: on }}
            style={{ flex: 1, height: HEIGHT, alignItems: "center", justifyContent: "center" }}
          >
            <Ionicons name={on ? o.iconActive : o.icon} size={ICON} color={on ? accent.accent_primary : colors.text_muted} />
          </PressableScale>
        );
      })}
      {share > 0 ? <Animated.View pointerEvents="none" style={[{ position: "absolute", bottom: -1, left: 0, width: share, height: LINE, backgroundColor: accent.accent_primary }, slide]} /> : null}
    </View>
  );
}
