import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { templeForCity, useLocalized, useTemples } from "@/core/catalog";
import { formatTime } from "@/core/format";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { shadow } from "@/core/theme/shadow";
import { AppText, Gradient, PressableScale } from "@/core/ui";
import { getFeaturedDarshan, useDarshanData } from "../data/api";
import { DarshanBadge } from "./DarshanBadge";

const S = tokens.spacing;
const C = tokens.colors;
const PLAY_SIZE = 44;
const R = tokens.radius.card;

/** Today's featured darshan on a dark player-style card. */
export const DarshanTodayWidget = React.memo(function DarshanTodayWidget() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { cityId } = usePrefs();
  useDarshanData(); // re-render when server data arrives
  useTemples();
  const darshan = getFeaturedDarshan(templeForCity(cityId).id);
  if (!darshan) return null;
  return (
    <PressableScale
      onPress={() => router.navigate(ROUTES.darshan)}
      accessibilityRole="button"
      style={[{ borderRadius: R, padding: S.md, backgroundColor: C.surface_dark, flexDirection: "row", alignItems: "center", gap: S.md }, shadow("raised")]}
    >
      <Gradient fill name="player" style={{ borderRadius: R }} />
      <View style={{ width: PLAY_SIZE, height: PLAY_SIZE, borderRadius: PLAY_SIZE / 2, backgroundColor: C.on_dark, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name="play" size={PLAY_SIZE / 2} color={C.surface_dark} />
      </View>
      <View style={{ flex: 1, gap: S.xs }}>
        <AppText variant="caption" tone="onDarkMuted">{t("darshan.todayTitle")}</AppText>
        <AppText variant="title_md" tone="onDark">{loc(darshan.title)}</AppText>
        <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
          <DarshanBadge state={darshan.state} />
          {darshan.state !== "live" && !!darshan.scheduled_at && (
            <AppText variant="caption" tone="onDarkMuted">{formatTime(darshan.scheduled_at)}</AppText>
          )}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={S.md + S.xs} color={C.on_dark_muted} />
    </PressableScale>
  );
});
