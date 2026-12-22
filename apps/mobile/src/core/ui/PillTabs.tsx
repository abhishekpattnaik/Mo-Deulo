import React, { useEffect, useRef } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { tokens } from "@modeula/ui-tokens";
import { MOTION } from "@/config";
import { tap } from "@/core/haptics";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

const S = tokens.spacing;
const HEIGHT = 40;
const WIDTH = 96;
const GAP = S.xs;
const STEP = WIDTH + GAP;

interface Props<K extends string> {
  options: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
}

/**
 * A row of pill tabs that scrolls sideways when it does not fit. Every pill
 * is the same width, so the highlight slides between them with a single
 * transform, and the row scrolls to keep the chosen pill in view.
 */
export function PillTabs<K extends string>({ options, value, onChange }: Props<K>) {
  const { colors, accent } = useTheme();
  const { width: screen } = useWindowDimensions();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const index = Math.max(0, options.findIndex((o) => o.key === value));
  const position = useSharedValue(index);
  useEffect(() => {
    position.value = withSpring(index, MOTION.spring);
    scroll.current?.scrollTo({ x: Math.max(0, index * STEP - (screen - WIDTH) / 2 + S.md), animated: true });
  }, [index, position, screen]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: position.value * STEP }] }));

  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: S.md }}>
      <View
        accessibilityRole="tablist"
        style={{ flexDirection: "row", gap: GAP, padding: S.xs, borderRadius: tokens.radius.pill, backgroundColor: colors.bg_subtle, borderWidth: 1, borderColor: colors.border_parchment }}
      >
        <Animated.View
          pointerEvents="none"
          style={[{ position: "absolute", top: S.xs, left: S.xs, width: WIDTH, height: HEIGHT, borderRadius: tokens.radius.pill, backgroundColor: accent.accent_primary }, shadow("card"), slide]}
        />
        {options.map((o) => {
          const on = o.key === value;
          return (
            <PressableScale
              key={o.key}
              onPress={() => { if (!on) { tap(); onChange(o.key); } }}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={{ width: WIDTH, height: HEIGHT, alignItems: "center", justifyContent: "center", paddingHorizontal: S.xs }}
            >
              <AppText variant="label" tone={on ? "onAccent" : "secondary"} numberOfLines={1}>{o.label}</AppText>
            </PressableScale>
          );
        })}
      </View>
    </ScrollView>
  );
}
