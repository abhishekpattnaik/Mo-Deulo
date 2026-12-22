import React, { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { RASHIFAL } from "@/config";
import { isRashiKey, RASHI_KEYS } from "@/core/catalog";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { shareCard } from "@/core/share";
import { AppText, Card, Chip, IconButton, MockBadge, SectionTitle, Segmented, useBottomSpace } from "@/core/ui";
import { ScoreBars } from "./components/ScoreBars";
import { getReading, type Period } from "./data/rashifal";

const S = tokens.spacing;
const SWATCH = 22;

/** The Rashifal tab inside Panji. */
export function RashifalScreen() {
  const { t } = useTranslation();
  const { rashi, setRashi } = usePrefs();
  const bottomSpace = useBottomSpace();
  const [period, setPeriod] = useState<Period>("daily");
  const selected = isRashiKey(rashi) ? rashi : null;
  const reading = useMemo(() => (selected ? getReading(selected, period) : null), [selected, period]);
  const readings = t("rashifal.readings", { returnObjects: true }) as string[];
  const colour = reading ? tokens.lucky_colour_themes[reading.luckyColour] : null;

  return (
    <ScrollView contentContainerStyle={{ padding: S.md, gap: S.md, paddingBottom: bottomSpace }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm }}>
        {RASHI_KEYS.map((key) => <Chip key={key} label={t(`rashi.${key}`)} selected={selected === key} onPress={() => setRashi(key)} />)}
      </ScrollView>

      {!selected || !reading || !colour ? (
        <Card variant="warm" style={{ gap: S.xs }}>
          <AppText variant="title_md">{t("rashifal.chooseRashi")}</AppText>
          <AppText tone="secondary">{t("rashifal.chooseRashiHint")}</AppText>
        </Card>
      ) : (
        <>
          <Segmented
            options={RASHIFAL.periods.map((p) => ({ key: p, label: t(`rashifal.periods.${p}`) }))}
            value={period}
            onChange={setPeriod}
          />
          <Card variant="warm" style={{ gap: S.md }}>
            <SectionTitle
              title={t(`rashi.${selected}`)}
              right={
                <IconButton
                  icon="share-social-outline"
                  label={t("common.share")}
                  onPress={() => void shareCard(`${t("rashifal.title")} · ${t(`rashi.${selected}`)}`, [
                    readings[reading.readingIndex],
                    `${t("rashifal.luckyColour")}: ${t(`lucky.${reading.luckyColour}`)}`,
                    `${t("rashifal.luckyNumber")}: ${reading.luckyNumber}`,
                  ])}
                />
              }
            />
            <AppText>{readings[reading.readingIndex]}</AppText>
            <ScoreBars scores={reading.scores} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.md, borderTopWidth: 1, borderTopColor: tokens.colors.border_default, paddingTop: S.sm }}>
              <View style={{ flexGrow: 1, gap: S.xxs }}>
                <AppText variant="caption" tone="muted">{t("rashifal.luckyColour")}</AppText>
                <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
                  {/* A swatch only: this colour never re-themes the app. */}
                  <View style={{ width: SWATCH, height: SWATCH, borderRadius: SWATCH / 2, backgroundColor: colour.accent_primary, borderWidth: 2, borderColor: colour.accent_border }} />
                  <AppText>{t(`lucky.${reading.luckyColour}`)}</AppText>
                </View>
              </View>
              <View style={{ flexGrow: 1, gap: S.xxs }}>
                <AppText variant="caption" tone="muted">{t("rashifal.luckyNumber")}</AppText>
                <AppText variant="title_md">{reading.luckyNumber}</AppText>
              </View>
              <View style={{ flexGrow: 1, gap: S.xxs }}>
                <AppText variant="caption" tone="muted">{t("rashifal.muhurat")}</AppText>
                <AppText variant="title_md">{reading.muhurat}</AppText>
              </View>
            </View>
          </Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
            <MockBadge />
            <AppText variant="caption" tone="muted" style={{ flex: 1 }}>{t("rashifal.sampleNote")}</AppText>
          </View>
        </>
      )}
    </ScrollView>
  );
}
