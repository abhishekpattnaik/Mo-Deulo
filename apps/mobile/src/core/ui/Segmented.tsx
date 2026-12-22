import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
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

/** A row of equal-width choices; exactly one is selected. */
export function Segmented<K extends string>({ options, value, onChange }: Props<K>) {
  const { colors, accent } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: "row", backgroundColor: colors.bg_subtle, borderRadius: tokens.radius.button, padding: S.xs, gap: S.xs }}
    >
      {options.map((o) => {
        const on = o.key === value;
        return (
          <PressableScale
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{
              flex: 1, minHeight: HEIGHT, alignItems: "center", justifyContent: "center",
              borderRadius: tokens.radius.button - S.xs,
              backgroundColor: on ? accent.accent_primary : colors.transparent,
            }}
          >
            <AppText variant="caption" tone={on ? "onAccent" : "secondary"} numberOfLines={1}>{o.label}</AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}
