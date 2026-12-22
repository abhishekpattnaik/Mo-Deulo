import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { DEFAULTS, ROUTES, SEGMENT_PARAM } from "@/config";
import { useLocalized } from "@/core/catalog";
import { useDateFormat } from "@/core/format";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Gradient, IconTile, MockBadge, Pill, PressableScale } from "@/core/ui";
import { getPanjiEntry, usePanjiData } from "../data/api";
import { PANJI_PAGE } from "../pages";

const S = tokens.spacing;
const R = tokens.radius.card;
const BAR = 5;
const TILE = 40;

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ width: "50%", paddingVertical: S.xs, paddingRight: S.sm }}>
      <AppText variant="caption" tone="muted">{label}</AppText>
      <AppText variant="label" numberOfLines={1}>{value}</AppText>
    </View>
  );
}

/**
 * Today's Panji at a glance: a card with a saffron bar down its left edge,
 * four facts in two columns, and a pill for the day's observance. Tapping it
 * opens the Panji page of the Astrology tab.
 */
export const PanjiTodayWidget = React.memo(function PanjiTodayWidget() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const fmt = useDateFormat();
  const { colors } = useTheme();
  const { cityId } = usePrefs();
  const data = usePanjiData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const panji = useMemo(() => getPanjiEntry(new Date(), cityId ?? DEFAULTS.cityId), [cityId, data]);
  if (!panji) return null;
  const festival = panji.festivals[0];
  return (
    <PressableScale
      onPress={() => router.navigate({ pathname: ROUTES.astrology, params: { [SEGMENT_PARAM]: PANJI_PAGE } })}
      accessibilityRole="button"
      style={[{ borderRadius: R, backgroundColor: colors.bg_surface, borderWidth: 1, borderColor: colors.border_parchment }, shadow("card")]}
    >
      <View style={{ borderRadius: R - 1, overflow: "hidden", flexDirection: "row" }}>
        <Gradient name="saffron_cta" direction="vertical" style={{ width: BAR }} />
        <View style={{ flex: 1, padding: S.md, gap: S.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
            <IconTile icon="calendar" gradient="saffron_cta" size={TILE} />
            <View style={{ flex: 1 }}>
              <AppText variant="title_md">{t("panji.todayTitle")}</AppText>
              <AppText variant="caption" tone="muted">{fmt.full(new Date())}</AppText>
            </View>
            {panji.mock?.is_mock ? <MockBadge /> : null}
            <Ionicons name="chevron-forward" size={S.md + S.xs} color={colors.text_muted} />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            <Fact label={t("panji.tithi")} value={`${loc(panji.tithi)} · ${loc(panji.paksha)}`} />
            <Fact label={t("panji.nakshatra")} value={loc(panji.nakshatra)} />
            <Fact label={t("panji.sunrise")} value={panji.sunrise} />
            <Fact label={t("panji.sunset")} value={panji.sunset} />
          </View>
          {festival ? <Pill compact selected icon="sparkles" label={`${loc(festival.name)} · ${t("panji.auspiciousDay")}`} /> : null}
        </View>
      </View>
    </PressableScale>
  );
});
