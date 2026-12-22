import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import type { QuickAction } from "@/core/feature";
import { shadow } from "@/core/theme/shadow";
import { AppText, Gradient, PressableScale } from "@/core/ui";

const S = tokens.spacing;
const C = tokens.colors;
const R = tokens.radius.tile;
const TILE_HEIGHT = 96;
const ICON = 26;
const WATERMARK = 72;
const WATERMARK_OPACITY = 0.16;

const Tile = React.memo(function Tile({ action }: { action: QuickAction }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <PressableScale
      onPress={() => router.navigate(action.route as Href)}
      accessibilityRole="button"
      style={[{ width: "48%", flexGrow: 1, height: TILE_HEIGHT, borderRadius: R, padding: S.md - S.xs, justifyContent: "space-between", overflow: "hidden" }, shadow("card")]}
    >
      <Gradient fill name={action.gradient} style={{ borderRadius: R }} />
      {/* Large faint copy of the icon as a background flourish */}
      <Ionicons
        name={action.icon}
        size={WATERMARK}
        color={C.on_dark}
        style={{ position: "absolute", right: -S.sm, bottom: -S.sm, opacity: WATERMARK_OPACITY }}
      />
      <Ionicons name={action.icon} size={ICON} color={C.on_dark} />
      <AppText variant="title_md" tone="onDark" numberOfLines={1}>{t(action.labelKey)}</AppText>
    </PressableScale>
  );
});

/** Coloured shortcut tiles, one per feature that registers a quick action. */
export const QuickActions = React.memo(function QuickActions({ actions }: { actions: QuickAction[] }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
      {actions.map((a) => <Tile key={a.route} action={a} />)}
    </View>
  );
});
