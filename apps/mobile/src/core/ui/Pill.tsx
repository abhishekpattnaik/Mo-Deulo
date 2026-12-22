import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import type { IconName } from "@/core/feature";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

const S = tokens.spacing;
const HEIGHT = 38;
const ICON = 15;
const HIT_SLOP = 6;

interface Props {
  label: string;
  icon?: IconName;
  selected?: boolean;
  /** Leave out for a pill that only shows something, e.g. a place. */
  onPress?: () => void;
  /** Smaller, for a tag inside a card. */
  compact?: boolean;
}

/** A rounded label with an optional icon: a filter, a shortcut or a tag. A selected pill takes the day's accent. */
export const Pill = React.memo(function Pill({ label, icon, selected, onPress, compact }: Props) {
  const { colors, accent } = useTheme();
  const fg = selected ? accent.on_accent_text : colors.text_secondary;
  const body = (
    <>
      {icon ? <Ionicons name={icon} size={ICON} color={selected ? accent.on_accent_text : accent.accent_primary} /> : null}
      <AppText variant={compact ? "caption" : "label"} style={{ color: fg }} numberOfLines={1}>{label}</AppText>
    </>
  );
  const style = [
    {
      minHeight: compact ? undefined : HEIGHT, flexDirection: "row" as const, alignItems: "center" as const, gap: S.xs + S.xxs,
      paddingHorizontal: compact ? S.sm + S.xxs : S.md - S.xxs, paddingVertical: compact ? S.xs : S.xs,
      borderRadius: tokens.radius.pill, borderWidth: 1, alignSelf: "flex-start" as const,
      backgroundColor: selected ? accent.accent_primary : colors.bg_surface,
      borderColor: selected ? accent.accent_primary : colors.border_parchment,
    },
    !compact && !selected && shadow("soft"),
  ];
  if (!onPress) return <View style={style}>{body}</View>;
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!selected }} hitSlop={HIT_SLOP} style={style}>
      {body}
    </PressableScale>
  );
});
