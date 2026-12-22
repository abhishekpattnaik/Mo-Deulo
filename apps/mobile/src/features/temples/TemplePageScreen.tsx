import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Image, ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import type { Post } from "@modeula/shared-types";
import { API, DARSHAN, isFeatureEnabled, ROUTES, TEMPLE_PAGE } from "@/config";
import { TempleArt, templeById, useIsFollowing, useLocalized, useTemples } from "@/core/catalog";
import { fetchTemplePosts, PostGrid } from "@/core/social";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Button, Card, Notice, Screen, ScreenHeader, SectionTitle, StatusPill } from "@/core/ui";
import { FollowButton } from "./components/FollowButton";
import { fetchUnlocked, NOTHING, type Unlocked } from "./data";

const S = tokens.spacing;
const ART_SIZE = 120;
const LOCK_ICON = 20;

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
  const following = useIsFollowing(templeId);
  // What following unlocks, kept with the temple it was fetched for.
  const [unlocked, setUnlocked] = useState<{ templeId: string; data: Unlocked } | null>(null);
  useEffect(() => {
    if (!templeId || !following) return;
    let cancelled = false;
    fetchUnlocked(templeId).then((data) => { if (!cancelled) setUnlocked({ templeId, data }); }).catch(() => {});
    return () => { cancelled = true; };
  }, [templeId, following]);
  const { live, pandits } = following && unlocked && unlocked.templeId === templeId ? unlocked.data : NOTHING;
  const [fetched, setFetched] = useState<{ templeId: string; posts: Post[] } | null>(null);
  useEffect(() => {
    if (!API.enabled || !templeId || !following) return;
    let cancelled = false;
    fetchTemplePosts(templeId).then((list) => { if (!cancelled) setFetched({ templeId, posts: list }); }).catch(() => {});
    return () => { cancelled = true; };
  }, [templeId, following]);
  const posts = following && fetched && fetched.templeId === templeId ? fetched.posts : [];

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

      <Card style={{ gap: S.sm }}>
        <View style={{ gap: S.xs }}>
          <AppText variant="title_md">{loc(temple.deity)}</AppText>
          <AppText tone="secondary">{loc(temple.tagline)}</AppText>
          {typeof temple.follower_count === "number" ? (
            <AppText variant="caption" tone="muted">{t("temples.followers", { count: temple.follower_count })}</AppText>
          ) : null}
        </View>
        <FollowButton templeId={temple.id} />
      </Card>

      {!following ? (
        // Live darshan, alerts, posts and the pandit list are for followers.
        <Card variant="warm" style={{ flexDirection: "row", gap: S.sm, alignItems: "center" }}>
          <Ionicons name="lock-closed" size={LOCK_ICON} color={accent.accent_primary} />
          <AppText tone="secondary" style={{ flex: 1 }}>{t("temples.followToUnlock")}</AppText>
        </Card>
      ) : null}

      {following && isFeatureEnabled("darshan") ? (
        <Card style={{ gap: S.sm }}>
          <SectionTitle title={t("temples.liveDarshan")} right={live ? <StatusPill label={t("temples.liveNow")} tone="error" /> : undefined} />
          <AppText tone="secondary">{live ? loc(live.title) : t("temples.notLive")}</AppText>
          <Button
            label={t("temples.watch")}
            variant={live ? "primary" : "secondary"}
            onPress={() => router.navigate({ pathname: ROUTES.darshan, params: { [DARSHAN.templeParam]: temple.id, [DARSHAN.openedAtParam]: String(Date.now()) } })}
          />
        </Card>
      ) : null}

      {temple.about ? (
        <Card style={{ gap: S.sm }}>
          <SectionTitle title={t("temples.about")} />
          <AppText tone="secondary">{loc(temple.about)}</AppText>
        </Card>
      ) : null}

      <Card style={{ gap: S.sm }}>
        <SectionTitle title={t("temples.pandits", { count: temple.pandit_count ?? pandits.length })} />
        {!following ? <AppText tone="secondary">{t("temples.panditsLocked")}</AppText> : null}
        {following && pandits.length === 0 ? <AppText tone="secondary">{t("temples.noPandits")}</AppText> : null}
        {pandits.map((p) => (
          <View key={p.id} style={{ gap: S.xs }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
              <AppText style={{ flex: 1 }}>{loc(p.name)}</AppText>
              {p.kyc_status === "verified" ? <StatusPill label={t("temples.verified")} tone="success" /> : null}
            </View>
            <AppText variant="caption" tone="secondary">{loc(p.speciality)} · {t("temples.years", { count: p.years_experience })}</AppText>
            {p.bio ? <AppText variant="caption" tone="muted">{loc(p.bio)}</AppText> : null}
          </View>
        ))}
      </Card>
      {isFeatureEnabled("booking") ? <Button label={t("temples.book")} variant="secondary" onPress={() => router.navigate(ROUTES.book)} /> : null}

      {/* The temple's posts, for its followers: the grid runs edge to edge, past the screen's padding. */}
      {following && posts.length > 0 ? (
        <View style={{ gap: S.sm }}>
          <SectionTitle title={t("temples.posts")} />
          <View style={{ marginHorizontal: -S.md }}><PostGrid posts={posts} title={loc(temple.name)} /></View>
        </View>
      ) : null}
    </Screen>
  );
}
