import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";
import type { LocalizedText } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { API, ENDPOINTS, ROUTES } from "@/config";
import { isRashiKey, RASHI_KEYS, useLocalized } from "@/core/catalog";
import { birthDetails, type BirthRequest } from "@/core/contracts";
import { apiPost, useStore } from "@/core/data";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { AppText, Button, Card, MockBadge, SummaryRow, useBottomSpace } from "@/core/ui";
import { DashaCard, TransitsCard, type Dasha } from "./components/DashaTransits";

const S = tokens.spacing;
const SIZE = 300;
const HALF = SIZE / 2;
const QUARTER = SIZE / 4;
const STROKE = 1.5;
const SIGN_SIZE = 10;
const PLANET_SIZE = 13;
const SIGN_OFFSET = 15;

/** Where each house sits in the North Indian diamond layout; house 1 is the top centre. */
const HOUSES: [number, number][] = [
  [HALF, QUARTER], [QUARTER, QUARTER / 2], [QUARTER / 2, QUARTER], [QUARTER, HALF],
  [QUARTER / 2, SIZE - QUARTER], [QUARTER, SIZE - QUARTER / 2], [HALF, SIZE - QUARTER], [SIZE - QUARTER, SIZE - QUARTER / 2],
  [SIZE - QUARTER / 2, SIZE - QUARTER], [SIZE - QUARTER, HALF], [SIZE - QUARTER / 2, QUARTER], [SIZE - QUARTER, QUARTER / 2],
];

interface Chart {
  dasha?: Dasha;
  rashi: string;
  nakshatra: LocalizedText;
  lagna: string;
  planets: { key: string; sign: string; house: number }[];
}

/** The chart frame, with what to write in each house. */
function Diamond({ labels }: { labels: { sign: string; planets: string }[] }) {
  const line = tokens.brand.maroon;
  return (
    <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} accessibilityRole="image">
      <Rect x={STROKE} y={STROKE} width={SIZE - STROKE * 2} height={SIZE - STROKE * 2} fill={tokens.colors.bg_surface} stroke={line} strokeWidth={STROKE} />
      <Line x1={0} y1={0} x2={SIZE} y2={SIZE} stroke={line} strokeWidth={STROKE} />
      <Line x1={SIZE} y1={0} x2={0} y2={SIZE} stroke={line} strokeWidth={STROKE} />
      <Line x1={HALF} y1={0} x2={SIZE} y2={HALF} stroke={line} strokeWidth={STROKE} />
      <Line x1={SIZE} y1={HALF} x2={HALF} y2={SIZE} stroke={line} strokeWidth={STROKE} />
      <Line x1={HALF} y1={SIZE} x2={0} y2={HALF} stroke={line} strokeWidth={STROKE} />
      <Line x1={0} y1={HALF} x2={HALF} y2={0} stroke={line} strokeWidth={STROKE} />
      {HOUSES.map(([x, y], i) => (
        <React.Fragment key={i}>
          <SvgText x={x} y={y - SIGN_OFFSET + SIGN_SIZE} fontSize={SIGN_SIZE} fill={tokens.colors.text_muted} textAnchor="middle">{labels[i].sign}</SvgText>
          <SvgText x={x} y={y + PLANET_SIZE} fontSize={PLANET_SIZE} fontWeight="600" fill={tokens.colors.text_primary} textAnchor="middle">{labels[i].planets}</SvgText>
        </React.Fragment>
      ))}
    </Svg>
  );
}

const SAMPLE_LABELS = HOUSES.map((_, i) => ({ sign: String(i + 1), planets: "" }));

/**
 * The Kundli tab inside Panji. With a server, the chart is calculated from the
 * devotee's birth details (which arrive through a contract from the profile
 * feature). The details are sent for the calculation and are not stored.
 */
export function KundliScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const bottomSpace = useBottomSpace();
  const { rashi, setRashi } = usePrefs();
  const { complete, request } = useStore(birthDetails);
  const [state, setState] = useState<{ for: BirthRequest; chart?: Chart; failed?: boolean } | null>(null);

  useEffect(() => {
    if (!API.enabled || !request) return;
    let cancelled = false;
    apiPost<Chart>(ENDPOINTS.chart, request)
      .then((chart) => { if (!cancelled) setState({ for: request, chart }); })
      .catch(() => { if (!cancelled) setState({ for: request, failed: true }); });
    return () => { cancelled = true; };
  }, [request]);

  // A result for earlier birth details is ignored once they change.
  const current = state && state.for === request ? state : null;
  const chart = current?.chart;

  if (!complete) {
    return (
      <ScrollView contentContainerStyle={{ padding: S.md, gap: S.md, paddingBottom: bottomSpace }}>
        <Card variant="warm" style={{ gap: S.md }}>
          <AppText>{t("rashifal.kundliNeedsBirth")}</AppText>
          <Button label={t("rashifal.addBirth")} onPress={() => router.navigate(ROUTES.profile)} />
        </Card>
      </ScrollView>
    );
  }

  // Whole-sign houses: the lagna's sign sits in house 1 and the signs follow in order.
  const lagnaIndex = chart && isRashiKey(chart.lagna) ? RASHI_KEYS.indexOf(chart.lagna) : 0;
  const labels = chart
    ? HOUSES.map((_, i) => ({
        sign: String(((lagnaIndex + i) % 12) + 1),
        planets: chart.planets.filter((p) => p.house === i + 1).map((p) => t(`rashifal.planets.${p.key}`)).join(" "),
      }))
    : SAMPLE_LABELS;

  return (
    <ScrollView contentContainerStyle={{ padding: S.md, gap: S.md, paddingBottom: bottomSpace }}>
      <Card style={{ alignItems: "center", gap: S.sm }}>
        <Diamond labels={labels} />
      </Card>

      {chart ? (
        <>
          <Card style={{ gap: S.sm }}>
            {isRashiKey(chart.rashi) && <SummaryRow label={t("rashifal.rashiLabel")} value={t(`rashi.${chart.rashi}`)} />}
            <SummaryRow label={t("rashifal.nakshatraLabel")} value={loc(chart.nakshatra)} />
            {isRashiKey(chart.lagna) && <SummaryRow label={t("rashifal.lagnaLabel")} value={t(`rashi.${chart.lagna}`)} />}
          </Card>
          {rashi === chart.rashi
            ? <AppText variant="caption" tone="success" style={{ textAlign: "center" }}>{t("rashifal.rashiSet")}</AppText>
            : <Button label={t("rashifal.useRashi")} variant="secondary" onPress={() => setRashi(chart.rashi)} />}
          <AppText variant="caption" tone="muted">{t("rashifal.legend")}</AppText>
          {chart.dasha ? <DashaCard dasha={chart.dasha} /> : null}
          <TransitsCard rashi={chart.rashi} lagna={chart.lagna} />
          <AppText variant="caption" tone="muted">{t("rashifal.calculatedNote")}</AppText>
        </>
      ) : !API.enabled ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
          <MockBadge />
          <AppText variant="caption" tone="muted" style={{ flex: 1 }}>{t("rashifal.kundliSample")}</AppText>
        </View>
      ) : (
        <AppText tone={current?.failed ? "error" : "secondary"} style={{ textAlign: "center" }}>
          {t(current?.failed ? "rashifal.chartFailed" : "rashifal.calculating")}
        </AppText>
      )}
    </ScrollView>
  );
}
