import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Image, ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { DARSHAN, isFeatureEnabled, ROUTES, TEMPLE_PAGE } from "@/config";
import { TempleArt, templeById, useLocalized, useTemples } from "@/core/catalog";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Button, Card, Notice, Screen, ScreenHeader, SectionTitle } from "@/core/ui";

const S = tokens.spacing;
const ART_SIZE = 120;

/**
 * A real temple's own page: the photos and description its trust keeps in the
 * portal, with the way on to its darshan and its sevas.
 */
export function TemplePageScreen({ templeId }: { templeId?: string }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { colors, accent } = useTheme();
  useTemples(); // re-render when the trust's changes arrive from the server
  const temple = templeById(templeId);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);

  if (!temple) {
    return <Screen header={<ScreenHeader title={t("temples.about")} />}><Notice tone="error" text={t("temples.notFound")} /></Screen>;
  }
  const photos = temple.photos ?? [];
  const height = width / TEMPLE_PAGE.photoAspectRatio;

  return (
    <Screen header={<ScreenHeader title={loc(temple.name)} />}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ gap: S.xs }}>
        {photos.length > 0 && width > 0 ? (
          <>
            <ScrollView
              horizontal pagingEnabled showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
              style={{ borderRadius: tokens.radius.card }}
            >
              {photos.map((photo) => (
                <Image
                  key={photo.id}
                  source={{ uri: photo.url }}
                  accessibilityLabel={photo.caption ? loc(photo.caption) : loc(temple.name)}
                  resizeMode="cover"
                  style={{ width, height, backgroundColor: colors.bg_subtle }}
                />
              ))}
            </ScrollView>
            <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
              <AppText variant="caption" tone="secondary" style={{ flex: 1 }} numberOfLines={2}>
                {photos[page]?.caption ? loc(photos[page].caption) : ""}
              </AppText>
              {photos.length > 1 ? <AppText variant="caption" tone="muted">{t("temples.photoOf", { n: page + 1, total: photos.length })}</AppText> : null}
            </View>
          </>
        ) : photos.length === 0 ? (
          <Card variant="warm" style={{ alignItems: "center", gap: S.sm }}>
            <TempleArt imageKey={temple.image_key} color={accent.accent_primary} size={ART_SIZE} />
            <AppText variant="caption" tone="muted">{t("temples.noPhotos")}</AppText>
          </Card>
        ) : null}
      </View>

      <Card style={{ gap: S.xs }}>
        <AppText variant="title_md">{loc(temple.deity)}</AppText>
        <AppText tone="secondary">{loc(temple.tagline)}</AppText>
      </Card>

      {temple.about ? (
        <Card style={{ gap: S.sm }}>
          <SectionTitle title={t("temples.about")} />
          <AppText tone="secondary">{loc(temple.about)}</AppText>
        </Card>
      ) : null}

      {isFeatureEnabled("darshan") ? (
        <Button
          label={t("temples.watch")}
          onPress={() => router.navigate({ pathname: ROUTES.darshan, params: { [DARSHAN.templeParam]: temple.id, [DARSHAN.openedAtParam]: String(Date.now()) } })}
        />
      ) : null}
      {isFeatureEnabled("booking") ? <Button label={t("temples.book")} variant="secondary" onPress={() => router.navigate(ROUTES.book)} /> : null}
    </Screen>
  );
}
