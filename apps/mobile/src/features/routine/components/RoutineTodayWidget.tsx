import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { shadow } from "@/core/theme/shadow";
import { AppText, Gradient, PressableScale } from "@/core/ui";
import { useRoutine } from "../data/routine";

const S = tokens.spacing;
const C = tokens.colors;
const R = tokens.radius.card;
const ICON = 30;

/**
 * Morning Darshan Mode: one tap marks today and opens Darshan. The streak is
 * shown quietly and is never presented as something lost.
 */
export const RoutineTodayWidget = React.memo(function RoutineTodayWidget() {
  const { t } = useTranslation();
  const router = useRouter();
  const { doneToday, streak, markDone } = useRoutine();
  const streakText = streak === 0 ? null : streak === 1 ? t("routine.streakOne") : t("routine.streak", { n: streak });

  return (
    <PressableScale
      onPress={() => { markDone(); router.navigate(ROUTES.darshan); }}
      accessibilityRole="button"
      style={[{ borderRadius: R, padding: S.md, flexDirection: "row", alignItems: "center", gap: S.md }, shadow("card")]}
    >
      <Gradient fill name="feature_routine" style={{ borderRadius: R }} />
      <Ionicons name={doneToday ? "checkmark-circle" : "sunny"} size={ICON} color={C.on_dark} />
      <View style={{ flex: 1 }}>
        <AppText variant="caption" tone="onDarkMuted">{t("routine.title")}</AppText>
        <AppText variant="title_md" tone="onDark">{doneToday ? t("routine.done") : t("routine.begin")}</AppText>
        <AppText variant="caption" tone="onDarkMuted">{streakText ?? t("routine.hint")}</AppText>
      </View>
      <Ionicons name="chevron-forward" size={S.md + S.xs} color={C.on_dark_muted} />
    </PressableScale>
  );
});
