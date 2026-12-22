import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ASTRO_PAGES, ROUTES, SEGMENT_PARAM } from "@/config";
import { isRashiKey } from "@/core/catalog";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { AppText, Card, IconTile, PressableScale } from "@/core/ui";
import { getReading } from "../data/rashifal";
import { ScoreBars } from "./ScoreBars";

const S = tokens.spacing;

/** "Your Day · [Rashi]": today's reading at a glance. Opens the Rashifal tab in Panji. */
export const RashifalTodayWidget = React.memo(function RashifalTodayWidget() {
  const { t } = useTranslation();
  const router = useRouter();
  const { rashi } = usePrefs();
  const selected = isRashiKey(rashi) ? rashi : null;
  const reading = useMemo(() => (selected ? getReading(selected, "daily") : null), [selected]);
  const readings = t("rashifal.readings", { returnObjects: true }) as string[];

  return (
    <PressableScale
      onPress={() => router.navigate({ pathname: ROUTES.astrology, params: { [SEGMENT_PARAM]: ASTRO_PAGES[3] } })}
      accessibilityRole="button"
    >
      <Card style={{ gap: S.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
          <IconTile icon="star" gradient="feature_panji" />
          <View style={{ flex: 1 }}>
            <AppText variant="caption" tone="muted">{t("rashifal.yourDay")}</AppText>
            <AppText variant="title_md">{selected ? t(`rashi.${selected}`) : t("rashifal.chooseRashi")}</AppText>
          </View>
          <Ionicons name="chevron-forward" size={S.md + S.xs} color={tokens.colors.text_muted} />
        </View>
        {reading ? (
          <>
            <AppText tone="secondary">{readings[reading.readingIndex]}</AppText>
            <ScoreBars scores={reading.scores} compact />
          </>
        ) : (
          <AppText tone="secondary">{t("rashifal.chooseRashiHint")}</AppText>
        )}
      </Card>
    </PressableScale>
  );
});
