import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { RASHIFAL } from "@/config";
import { AppText } from "@/core/ui";
import { SCORE_KEYS, type Reading } from "../data/rashifal";

const S = tokens.spacing;
const R = RASHIFAL.scoreBarHeight / 2;

/** Four scannable bars. Colours are fixed tokens, one per area of life. */
export const ScoreBars = React.memo(function ScoreBars({ scores, compact }: { scores: Reading["scores"]; compact?: boolean }) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: compact ? S.xs : S.sm }}>
      {SCORE_KEYS.map((key) => (
        <View key={key} style={{ gap: S.xxs }} accessible accessibilityLabel={`${t(`rashifal.scores.${key}`)}: ${scores[key]}`}>
          {!compact && (
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <AppText variant="caption" tone="secondary">{t(`rashifal.scores.${key}`)}</AppText>
              <AppText variant="caption" tone="muted">{scores[key]}</AppText>
            </View>
          )}
          <View style={{ height: RASHIFAL.scoreBarHeight, borderRadius: R, backgroundColor: tokens.rashifal.track, overflow: "hidden" }}>
            <View style={{ width: `${(scores[key] / RASHIFAL.maxScore) * 100}%`, height: "100%", borderRadius: R, backgroundColor: tokens.rashifal[key] }} />
          </View>
        </View>
      ))}
    </View>
  );
});
