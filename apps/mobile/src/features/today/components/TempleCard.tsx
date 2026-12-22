import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { isFeatureEnabled, ROUTES, TEMPLE_PAGE } from "@/config";
import { TempleArt, templeForCity, useCities, useFollowedTemples, useLocalized, useTemples } from "@/core/catalog";
import type { IconName } from "@/core/feature";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Card, Chip, PressableScale, SectionTitle } from "@/core/ui";

const S = tokens.spacing;
const ROW_ICON = 18;

/** A row that leads somewhere: an icon, a line of text and a chevron. */
function LinkRow({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors, accent } = useTheme();
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingVertical: S.sm, borderTopWidth: 1, borderColor: colors.border_parchment }}>
      <Ionicons name={icon} size={ROW_ICON} color={accent.accent_primary} />
      <AppText style={{ flex: 1 }}>{label}</AppText>
      <Ionicons name="chevron-forward" size={ROW_ICON} color={colors.text_muted} />
    </PressableScale>
  );
}

/** The devotee's temple and city, with the ways to the temple directory and to upcoming alerts. */
export const TempleCard = React.memo(function TempleCard() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { colors, accent } = useTheme();
  const router = useRouter();
  const { cityId, setCity } = usePrefs();
  const cities = useCities();
  const followed = useFollowedTemples().length;
  useTemples();
  const temple = templeForCity(cityId);
  return (
    <Card style={{ gap: S.sm }}>
      <SectionTitle title={t("today.myTemples")} />
      <View style={{ flexDirection: "row", gap: S.md, alignItems: "center" }}>
        {/* The temple's own cover photo when its trust has added one; otherwise the drawing. Tapping opens the temple's page. */}
        <PressableScale
          disabled={!isFeatureEnabled("temples")}
          onPress={() => router.navigate({ pathname: ROUTES.templePage, params: { templeId: temple.id } })}
          accessibilityRole="button"
          accessibilityLabel={t("today.aboutTemple", { temple: loc(temple.name) })}
        >
          {temple.cover_url ? (
            <Image source={{ uri: temple.cover_url }} resizeMode="cover" style={{ width: TEMPLE_PAGE.coverThumbSize, height: TEMPLE_PAGE.coverThumbSize, borderRadius: tokens.radius.button, backgroundColor: colors.bg_subtle }} />
          ) : (
            <TempleArt imageKey={temple.image_key} color={accent.accent_primary} size={TEMPLE_PAGE.coverThumbSize} />
          )}
        </PressableScale>
        <View style={{ flex: 1, gap: S.xs }}>
          <AppText variant="title_md">{loc(temple.name)}</AppText>
          <AppText tone="secondary">{loc(temple.deity)}</AppText>
          {cityId === null && <AppText variant="caption" tone="accent">{t("today.selectCity")}</AppText>}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm, marginTop: S.xs }}>
            {cities.map((c) => <Chip key={c.id} label={loc(c.name)} selected={cityId === c.id} onPress={() => setCity(c.id)} />)}
          </View>
        </View>
      </View>
      <View>
        {isFeatureEnabled("temples") ? <LinkRow icon="business-outline" label={t("today.followedTemples", { count: followed })} onPress={() => router.navigate(ROUTES.temples)} /> : null}
        {isFeatureEnabled("alerts") ? <LinkRow icon="notifications-outline" label={t("today.upcomingAlerts")} onPress={() => router.navigate(ROUTES.alerts)} /> : null}
      </View>
    </Card>
  );
});
