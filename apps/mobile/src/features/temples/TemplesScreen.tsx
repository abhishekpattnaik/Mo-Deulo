import { useRouter } from "expo-router";
import React from "react";
import { Image, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES, TEMPLE_PAGE } from "@/config";
import { cityById, TempleArt, useLocalized, useTemples } from "@/core/catalog";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Card, PressableScale, Screen, ScreenHeader } from "@/core/ui";
import { FollowButton } from "./components/FollowButton";

const S = tokens.spacing;

/** Every temple, to browse and follow. Tapping a temple opens its page. */
export function TemplesScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { colors, accent } = useTheme();
  const temples = useTemples();
  return (
    <Screen header={<ScreenHeader title={t("temples.allTemples")} />}>
      <AppText tone="secondary">{t("temples.directoryHint")}</AppText>
      {temples.map((temple) => (
        <Card key={temple.id} style={{ gap: S.sm }}>
          <PressableScale
            onPress={() => router.navigate({ pathname: ROUTES.templePage, params: { templeId: temple.id } })}
            accessibilityRole="button"
            accessibilityLabel={loc(temple.name)}
            style={{ flexDirection: "row", gap: S.md, alignItems: "center" }}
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
            <View style={{ flex: 1, gap: S.xs }}>
              <AppText variant="title_md">{loc(temple.name)}</AppText>
              <AppText tone="secondary">{loc(temple.deity)}{cityById(temple.city_id) ? ` · ${loc(cityById(temple.city_id)!.name)}` : ""}</AppText>
              {typeof temple.follower_count === "number" ? (
                <AppText variant="caption" tone="muted">{t("temples.followers", { count: temple.follower_count })}</AppText>
              ) : null}
            </View>
          </PressableScale>
          <FollowButton templeId={temple.id} />
        </Card>
      ))}
    </Screen>
  );
}
