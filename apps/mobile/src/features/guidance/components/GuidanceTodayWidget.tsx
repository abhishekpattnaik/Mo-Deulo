import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { DEFAULTS, GUIDANCE, ROUTES } from "@/config";
import { templeForCity, useLocalized, useTemples } from "@/core/catalog";
import { observances, sevaSummaries, type SevaSummary } from "@/core/contracts";
import { useStore } from "@/core/data";
import { formatMoney, isoDate, parseIsoDate } from "@/core/format";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Card, PressableScale, SectionTitle } from "@/core/ui";
import { LIFE_NEEDS, RITUALS_FOR } from "../data/guidance";

const S = tokens.spacing;
const DAY_MS = 86_400_000;
const ICON = 20;

const SevaRow = React.memo(function SevaRow({ seva, onOpen }: { seva: SevaSummary; onOpen: (id: string) => void }) {
  const loc = useLocalized();
  return (
    <PressableScale onPress={() => onOpen(seva.id)} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingVertical: S.xs }}>
      <AppText style={{ flex: 1 }}>{loc(seva.name)}</AppText>
      {/* The price is always shown before the devotee taps through. */}
      <AppText variant="price" tone="accent">{formatMoney(seva.price_paise)}</AppText>
      <Ionicons name="chevron-forward" size={ICON - 2} color={tokens.colors.text_muted} />
    </PressableScale>
  );
});

/**
 * Two things on Today: a ritual suggested for a coming observance, and the
 * five life needs with the sevas the devotee's temple offers for each.
 * Seva names and prices arrive through a contract, not from the booking feature.
 */
export const GuidanceTodayWidget = React.memo(function GuidanceTodayWidget() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { colors, accent } = useTheme();
  const { cityId } = usePrefs();
  useTemples();
  const temple = templeForCity(cityId);
  const sevas = useStore(sevaSummaries);
  const upcoming = useStore(observances);
  const [need, setNeed] = useState<string | null>(null);

  const atTemple = useMemo(() => new Map(sevas.filter((s) => s.temple_id === temple.id).map((s) => [s.id, s])), [sevas, temple.id]);
  const forIds = (ids: string[]) => ids.flatMap((id) => (atTemple.has(id) ? [atTemple.get(id)!] : [])).slice(0, GUIDANCE.maxSevasPerNeed);

  // The nearest coming observance that has a recommended ritual, within the lead time.
  const suggestion = useMemo(() => {
    const today = parseIsoDate(isoDate(new Date())).getTime();
    return upcoming
      .filter((o) => o.city_id === (cityId ?? DEFAULTS.cityId) && RITUALS_FOR[o.key])
      .map((o) => ({ ...o, days: Math.round((parseIsoDate(o.date).getTime() - today) / DAY_MS) }))
      .filter((o) => o.days >= 0 && o.days <= GUIDANCE.surfaceDaysBefore)
      .sort((a, b) => a.days - b.days)[0];
  }, [upcoming, cityId]);
  const suggested = suggestion ? forIds(RITUALS_FOR[suggestion.key]) : [];
  const open = (sevaId: string) => router.push({ pathname: ROUTES.sevaDetails, params: { sevaId } });
  const when = (days: number) => (days === 0 ? t("guidance.today") : days === 1 ? t("guidance.tomorrow") : t("guidance.inDays", { n: days }));

  return (
    <View style={{ gap: S.md }}>
      {suggestion && suggested.length > 0 && (
        <Card variant="tinted" style={{ gap: S.xs }}>
          <AppText variant="caption" tone="muted">{t("guidance.upcoming")} · {when(suggestion.days)}</AppText>
          <AppText variant="title_md">{loc(suggestion.name)}</AppText>
          <AppText variant="caption" tone="secondary">{t("guidance.recommended")}</AppText>
          {suggested.map((s) => <SevaRow key={s.id} seva={s} onOpen={open} />)}
        </Card>
      )}

      <Card style={{ gap: S.sm }}>
        <SectionTitle title={t("guidance.needsTitle")} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
          {LIFE_NEEDS.map((n) => {
            const on = need === n.key;
            return (
              <PressableScale
                key={n.key}
                onPress={() => setNeed(on ? null : n.key)}
                accessibilityRole="button"
                accessibilityState={{ expanded: on }}
                style={{
                  flexDirection: "row", alignItems: "center", gap: S.xs, paddingHorizontal: S.sm + S.xs, minHeight: 40,
                  borderRadius: tokens.radius.pill, borderWidth: 1,
                  backgroundColor: on ? accent.accent_primary : colors.bg_surface,
                  borderColor: on ? accent.accent_primary : colors.border_default,
                }}
              >
                <Ionicons name={n.icon} size={ICON - 4} color={on ? accent.on_accent_text : accent.accent_primary} />
                <AppText variant="caption" tone={on ? "onAccent" : "secondary"}>{t(`guidance.needs.${n.key}`)}</AppText>
              </PressableScale>
            );
          })}
        </View>
        {need === null ? (
          <AppText variant="caption" tone="muted">{t("guidance.needsHint")}</AppText>
        ) : (
          <View style={{ borderTopWidth: 1, borderTopColor: colors.border_default, paddingTop: S.sm, gap: S.xs }}>
            <AppText variant="caption" tone="muted">{t("guidance.atTemple", { temple: loc(temple.name) })}</AppText>
            {forIds(LIFE_NEEDS.find((n) => n.key === need)?.sevaIds ?? []).map((s) => <SevaRow key={s.id} seva={s} onOpen={open} />)}
            {forIds(LIFE_NEEDS.find((n) => n.key === need)?.sevaIds ?? []).length === 0 && <AppText tone="secondary">{t("guidance.noSevas")}</AppText>}
            <AppText variant="caption" tone="muted">{t("guidance.sampleNote")}</AppText>
          </View>
        )}
      </Card>
    </View>
  );
});
