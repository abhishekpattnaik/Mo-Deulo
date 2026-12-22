import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { DarshanBadge } from "@/components/DarshanBadge";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { MockBadge } from "@/components/MockBadge";
import { PanjiFacts } from "@/components/PanjiFacts";
import { PressableScale } from "@/components/PressableScale";
import { TempleArt } from "@/components/TempleArt";
import { useLocalized } from "@/components/useLocalized";
import { formatTime } from "@/components/formatTime";
import { getToday } from "@/mocks/api";
import { cities, DEFAULT_CITY_ID } from "@/mocks/temples";
import { usePrefs } from "@/state/prefs";
import { useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;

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

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScrollView contentContainerStyle={{ padding: S.md, gap: S.md, paddingBottom: S.xl }}>
        {/* Header */}
        <View style={{ gap: S.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
            <Logo size={52} />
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
            <PanjiFacts panji={panji} />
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
                        <AppText variant="caption" tone="secondary">{formatTime(darshan.scheduled_at)}</AppText>
                      )}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.text_muted} />
                </View>
              </Card>
            </PressableScale>
          </Animated.View>
        )}

        {/* Create Your Temple */}
        <Animated.View entering={FadeInDown.delay(210).duration(250)}>
          <PressableScale onPress={() => router.navigate("/temple")} accessibilityRole="button">
            <Card tinted style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
              <Ionicons name="color-palette-outline" size={28} color={accent.accent_primary} />
              <View style={{ flex: 1 }}>
                <AppText variant="title_md">{t("temple.title")}</AppText>
                <AppText variant="caption" tone="secondary">{t("temple.entryHint")}</AppText>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.text_muted} />
            </Card>
          </PressableScale>
        </Animated.View>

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
