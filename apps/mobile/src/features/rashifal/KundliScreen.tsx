import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { birthDetails } from "@/core/contracts";
import { useStore } from "@/core/data";
import { AppText, Button, Card, MockBadge } from "@/core/ui";

const S = tokens.spacing;
const SIZE = 300;
const HALF = SIZE / 2;
const QUARTER = SIZE / 4;
const STROKE = 1.5;
const LABEL_SIZE = 13;

/** Where each house number sits in the North Indian diamond layout. */
const HOUSES: [number, number][] = [
  [HALF, QUARTER], [QUARTER, QUARTER / 2], [QUARTER / 2, QUARTER], [QUARTER, HALF],
  [QUARTER / 2, SIZE - QUARTER], [QUARTER, SIZE - QUARTER / 2], [HALF, SIZE - QUARTER], [SIZE - QUARTER, SIZE - QUARTER / 2],
  [SIZE - QUARTER / 2, SIZE - QUARTER], [SIZE - QUARTER, HALF], [SIZE - QUARTER / 2, QUARTER], [SIZE - QUARTER, QUARTER / 2],
];

/** The Kundli tab inside Panji: a sample chart until charts are calculated on the server. */
export function KundliScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { complete } = useStore(birthDetails);
  const line = tokens.brand.maroon;

  return (
    <ScrollView contentContainerStyle={{ padding: S.md, gap: S.md, paddingBottom: S.xl }}>
      {!complete ? (
        <Card variant="warm" style={{ gap: S.md }}>
          <AppText>{t("rashifal.kundliNeedsBirth")}</AppText>
          <Button label={t("rashifal.addBirth")} onPress={() => router.navigate(ROUTES.profile)} />
        </Card>
      ) : (
        <>
          <Card style={{ alignItems: "center", gap: S.sm }}>
            <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} accessibilityRole="image">
              <Rect x={STROKE} y={STROKE} width={SIZE - STROKE * 2} height={SIZE - STROKE * 2} fill={tokens.colors.bg_surface} stroke={line} strokeWidth={STROKE} />
              <Line x1={0} y1={0} x2={SIZE} y2={SIZE} stroke={line} strokeWidth={STROKE} />
              <Line x1={SIZE} y1={0} x2={0} y2={SIZE} stroke={line} strokeWidth={STROKE} />
              <Line x1={HALF} y1={0} x2={SIZE} y2={HALF} stroke={line} strokeWidth={STROKE} />
              <Line x1={SIZE} y1={HALF} x2={HALF} y2={SIZE} stroke={line} strokeWidth={STROKE} />
              <Line x1={HALF} y1={SIZE} x2={0} y2={HALF} stroke={line} strokeWidth={STROKE} />
              <Line x1={0} y1={HALF} x2={HALF} y2={0} stroke={line} strokeWidth={STROKE} />
              {HOUSES.map(([x, y], i) => (
                <SvgText key={i} x={x} y={y + LABEL_SIZE / 3} fontSize={LABEL_SIZE} fill={tokens.colors.text_secondary} textAnchor="middle">{i + 1}</SvgText>
              ))}
            </Svg>
          </Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
            <MockBadge />
            <AppText variant="caption" tone="muted" style={{ flex: 1 }}>{t("rashifal.kundliSample")}</AppText>
          </View>
        </>
      )}
    </ScrollView>
  );
}
