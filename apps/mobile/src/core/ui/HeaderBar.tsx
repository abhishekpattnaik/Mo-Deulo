import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

const S = tokens.spacing;
const CHEVRON = 16;

interface Props {
  title: string;
  /** Under the title, e.g. the date. */
  subtitle?: string;
  /** A small chevron after the title, when the title itself can be tapped. */
  onTitlePress?: () => void;
  /** Buttons on the right, e.g. the bell and the gear. */
  right?: React.ReactNode;
  left?: React.ReactNode;
}

/** The top of a tab's screen: its name in the serif display face, with round buttons on the right. */
export function HeaderBar({ title, subtitle, onTitlePress, right, left }: Props) {
  const { colors } = useTheme();
  const name = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: S.xs }}>
      <AppText variant="display" numberOfLines={1} style={{ flexShrink: 1 }}>{title}</AppText>
      {onTitlePress ? <Ionicons name="chevron-down" size={CHEVRON} color={colors.text_secondary} /> : null}
    </View>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingHorizontal: S.md, paddingTop: S.sm, paddingBottom: S.sm }}>
      {left}
      <View style={{ flex: 1 }}>
        {onTitlePress ? <PressableScale onPress={onTitlePress} accessibilityRole="button" accessibilityLabel={title}>{name}</PressableScale> : name}
        {subtitle ? <AppText variant="caption" tone="muted" numberOfLines={1}>{subtitle}</AppText> : null}
      </View>
      {right ? <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>{right}</View> : null}
    </View>
  );
}
