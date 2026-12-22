import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import type { DarshanState } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MockBadge } from "@/components/MockBadge";
import { PressableScale } from "@/components/PressableScale";
import { TempleArt } from "@/components/TempleArt";
import { useLocalized } from "@/components/useLocalized";
import { getToday } from "@/mocks/api";
import { cities, DEFAULT_CITY_ID } from "@/mocks/temples";
import { usePrefs } from "@/state/prefs";
import { useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ width: "50%", paddingVertical: S.xs, paddingRight: S.sm }}>
      <AppText variant="caption" tone="muted">{label}</AppText>
      <AppText variant="title_md">{value}</AppText>
    </View>
  );
}

/** Status colours are fixed tokens: the LIVE badge is never lucky-tinted. */
function DarshanBadge({ state }: { state: DarshanState }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const live = state === "live";
  return (
    <View style={{
      flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start",
      backgroundColor: live ? colors.status_live : colors.bg_subtle,
      borderRadius: tokens.radius.pill, paddingHorizontal: S.sm, paddingVertical: 2,
    }}>
      {live && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFFFFF" }} />}
      <AppText variant="caption" style={{ color: live ? "#FFFFFF" : colors.text_secondary }}>
        {t(`darshan.state.${state}`)}
      </AppText>
    </View>
  );
}

export default function Today() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { colors, accent, luckyKey, luckySource } = useTheme();
  const { cityId, setCity } = usePrefs();

  const today = useMemo(() => getToday(cityId ?? DEFAULT_CITY_ID), [cityId]);
  const { temple, panji, darshan } = today;

  const now = new Date();
  const weekdays = t("weekdays", { returnObjects: true }) as string[];
  const months = t("months", { returnObjects: true }) as string[];
  const dateLabel = `${weekdays[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
  const time = (iso?: string) =>
    iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : "";

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScrollView contentContainerStyle={{ padding: S.md, gap: S.md, paddingBottom: S.xl }}>
        {/* Header */}
        <View style={{ gap: S.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
            <View style={{
              width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center",
              backgroundColor: accent.accent_soft_bg, borderWidth: 1, borderColor: accent.accent_border,
            }}>
              <TempleArt imageKey="temple_rekha" color={accent.accent_primary} size={32} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="title_lg">{t("app.name")}</AppText>
              <AppText variant="caption" tone="muted">{t("today.greeting")} · {dateLabel}</AppText>
            </View>
          </View>
          <LanguageSwitcher />
        </View>

        {/* City / temple */}
        <Animated.View entering={FadeInDown.duration(250)}>
          <Card style={{ flexDirection: "row", gap: S.md, alignItems: "center" }}>
            <TempleArt imageKey={temple.image_key} color={accent.accent_primary} />
            <View style={{ flex: 1, gap: S.xs }}>
              <AppText variant="title_md">{loc(temple.name)}</AppText>
              <AppText tone="secondary">{loc(temple.deity)}</AppText>
              {cityId === null && <AppText variant="caption" tone="accent">{t("today.selectCity")}</AppText>}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm, marginTop: S.xs }}>
                {cities.map((c) => (
                  <Chip key={c.id} label={loc(c.name)} selected={cityId === c.id} onPress={() => setCity(c.id)} />
                ))}
              </View>
            </View>
          </Card>
        </Animated.View>

        {/* Lucky colour */}
        {luckyKey && (
          <Animated.View entering={FadeInDown.delay(60).duration(250)}>
            <Card tinted style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: accent.accent_primary }} />
              <View style={{ flex: 1 }}>
                <AppText variant="caption" tone="secondary">{t("today.luckyTitle")}</AppText>
                <AppText variant="title_md" tone="accent">{t(`lucky.${luckyKey}`)}</AppText>
                <AppText variant="caption" tone="muted">
                  {luckySource === "panji" ? t("today.luckySourcePanji")
                    : luckySource === "preview" ? t("settings.previewDay")
                    : t("today.luckySourceWeekday")}
                </AppText>
              </View>
            </Card>
          </Animated.View>
        )}

        {/* Panji */}
        <Animated.View entering={FadeInDown.delay(120).duration(250)}>
          <Card style={{ gap: S.sm }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <AppText variant="title_md">{t("today.panjiTitle")}</AppText>
              {panji.mock?.is_mock && <MockBadge />}
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              <Fact label={t("panji.tithi")} value={loc(panji.tithi)} />
              <Fact label={t("panji.paksha")} value={loc(panji.paksha)} />
              <Fact label={t("panji.nakshatra")} value={loc(panji.nakshatra)} />
              <Fact label={t("panji.yoga")} value={loc(panji.yoga)} />
              <Fact label={t("today.sunrise")} value={panji.sunrise} />
              <Fact label={t("today.sunset")} value={panji.sunset} />
            </View>
            <View style={{ borderTopWidth: 1, borderTopColor: colors.border_default, paddingTop: S.sm, gap: S.xs }}>
              <AppText variant="caption" tone="muted">{t("today.festivals")}</AppText>
              {panji.festivals.length === 0
                ? <AppText tone="secondary">{t("today.noFestival")}</AppText>
                : panji.festivals.map((f) => <AppText key={f.id}>{loc(f.name)}</AppText>)}
            </View>
          </Card>
        </Animated.View>

        {/* Darshan */}
        {darshan && (
          <Animated.View entering={FadeInDown.delay(180).duration(250)}>
            <PressableScale onPress={() => router.navigate("/darshan")} accessibilityRole="button">
              <Card style={{ gap: S.sm }}>
                <AppText variant="caption" tone="muted">{t("today.darshanTitle")}</AppText>
                <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
                  <View style={{ flex: 1, gap: S.xs }}>
                    <AppText variant="title_md">{loc(darshan.title)}</AppText>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
                      <DarshanBadge state={darshan.state} />
                      {darshan.state !== "live" && !!darshan.scheduled_at && (
                        <AppText variant="caption" tone="secondary">{time(darshan.scheduled_at)}</AppText>
                      )}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.text_muted} />
                </View>
              </Card>
            </PressableScale>
          </Animated.View>
        )}

        {/* Book seva CTA */}
        <Animated.View entering={FadeInDown.delay(240).duration(250)}>
          <PressableScale
            onPress={() => router.navigate("/book")}
            accessibilityRole="button"
            style={{
              backgroundColor: accent.accent_primary, borderRadius: tokens.radius.button,
              paddingVertical: S.md - 2, paddingHorizontal: S.md, minHeight: 52,
              flexDirection: "row", alignItems: "center", justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1 }}>
              <AppText variant="title_md" tone="onAccent">{t("today.bookSeva")}</AppText>
              <AppText variant="caption" tone="onAccent" style={{ opacity: 0.9 }}>{t("today.bookSevaHint")}</AppText>
            </View>
            <Ionicons name="arrow-forward" size={20} color={accent.on_accent_text} />
          </PressableScale>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
