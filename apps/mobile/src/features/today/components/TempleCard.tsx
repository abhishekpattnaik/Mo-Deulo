import { useRouter } from "expo-router";
import React from "react";
import { Image, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { isFeatureEnabled, ROUTES, TEMPLE_PAGE } from "@/config";
import { TempleArt, templeForCity, useCities, useLocalized, useTemples } from "@/core/catalog";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Card, Chip, PressableScale } from "@/core/ui";

const S = tokens.spacing;

/** The devotee's temple, with the city picker. */
export const TempleCard = React.memo(function TempleCard() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { colors, accent } = useTheme();
  const router = useRouter();
  const { cityId, setCity } = usePrefs();
  const cities = useCities();
  useTemples();
  const temple = templeForCity(cityId);
  return (
    <Card style={[{ flexDirection: "row", gap: S.md, alignItems: "center" }, shadow("raised")]}>
      {/* The temple's own cover photo when its trust has added one; otherwise the drawing. Tapping opens the temple's page. */}
      <PressableScale
        disabled={!isFeatureEnabled("temples")}
        onPress={() => router.navigate({ pathname: ROUTES.templePage, params: { templeId: temple.id } })}
        accessibilityRole="button"
        accessibilityLabel={t("today.aboutTemple", { temple: loc(temple.name) })}
      >
        {temple.cover_url ? (
          <Image
            source={{ uri: temple.cover_url }}
            resizeMode="cover"
            style={{ width: TEMPLE_PAGE.coverThumbSize, height: TEMPLE_PAGE.coverThumbSize, borderRadius: tokens.radius.button, backgroundColor: colors.bg_subtle }}
          />
        ) : (
          <TempleArt imageKey={temple.image_key} color={accent.accent_primary} size={TEMPLE_PAGE.coverThumbSize} />
        )}
      </PressableScale>
      <View style={{ flex: 1, gap: S.xs }}>
        <AppText variant="title_md">{loc(temple.name)}</AppText>
        <AppText tone="secondary">{loc(temple.deity)}</AppText>
        {cityId === null && <AppText variant="caption" tone="accent">{t("today.selectCity")}</AppText>}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm, marginTop: S.xs }}>
          {cities.map((c) => (
            <Chip key={c.id} label={loc(c.name)} selected={cityId === c.id} onPress={() => setCity(c.id)} />
          ))}
        </View>
        {isFeatureEnabled("temples") ? (
          <PressableScale onPress={() => router.navigate(ROUTES.temples)} accessibilityRole="button">
            <AppText variant="caption" tone="accent">{t("today.allTemples")}</AppText>
          </PressableScale>
        ) : null}
      </View>
    </Card>
  );
});
