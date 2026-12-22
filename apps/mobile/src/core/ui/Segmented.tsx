import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { tokens } from "@modeula/ui-tokens";
import { MOTION } from "@/config";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

const S = tokens.spacing;
const HEIGHT = 40;

interface Props<K extends string> {
  options: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
}

/** A row of equal-width choices; exactly one is selected. The highlight slides to the chosen one. */
export function Segmented<K extends string>({ options, value, onChange }: Props<K>) {
  const { colors, accent } = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.key === value));
  // Each choice is one equal share of the row inside its padding, with a gap between shares.
  const share = options.length > 0 ? (width - S.xs * 2 - S.xs * (options.length - 1)) / options.length : 0;
  const position = useSharedValue(index);
  useEffect(() => { position.value = withSpring(index, MOTION.spring); }, [index, position]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: position.value * (share + S.xs) }] }));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flexDirection: "row", backgroundColor: colors.bg_subtle, borderRadius: tokens.radius.button, padding: S.xs, gap: S.xs }}
    >
      {share > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            { position: "absolute", top: S.xs, left: S.xs, width: share, height: HEIGHT, borderRadius: tokens.radius.button - S.xs, backgroundColor: accent.accent_primary },
            slide,
          ]}
        />
      ) : null}
      {options.map((o) => {
        const on = o.key === value;
        return (
          <PressableScale
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{ flex: 1, minHeight: HEIGHT, alignItems: "center", justifyContent: "center" }}
          >
            <AppText variant="caption" tone={on ? "onAccent" : "secondary"} numberOfLines={1}>{o.label}</AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}
