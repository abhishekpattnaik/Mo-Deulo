import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { FlatList, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import type { Post } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { API, DEFAULTS, ROUTES, SOCIAL } from "@/config";
import { useFollowedTemples } from "@/core/catalog";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { openSheet, PostCard, PostCardSkeleton, useMyPublicProfile, useUnreadActivity } from "@/core/social";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Button, Card, Gradient, HeaderBar, IconButton, SectionTitle, useBottomSpace } from "@/core/ui";
import { StoriesBar } from "./components/StoriesBar";
import { syncFeed, useFeed, useFeedReady, useSuggested } from "./data/feed";

const S = tokens.spacing;
type Row = { key: string; post?: Post; divider?: boolean };
const Gap = () => <View style={{ height: S.sm }} />;

/**
 * The Feed tab: the bar of circles, then every post from the temples and
 * devotees someone follows, newest first. When that runs short, suggested
 * posts follow under their own heading, so the feed is never bare.
 */
export function FeedScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { cityId } = usePrefs();
  const bottomSpace = useBottomSpace();
  const feed = useFeed();
  const ready = useFeedReady();
  const suggested = useSuggested();
  const me = useMyPublicProfile();
  const unread = useUnreadActivity();
  const followsNone = useFollowedTemples().length === 0;
  const [refreshing, setRefreshing] = useState(false);

  const rows = useMemo<Row[]>(() => {
    const mine = feed.map((post) => ({ key: post.id, post }));
    if (feed.length >= SOCIAL.suggestBelow) return mine;
    const seen = new Set(feed.map((p) => p.id));
    const more = suggested.filter((p) => !seen.has(p.id)).map((post) => ({ key: `s-${post.id}`, post }));
    return more.length ? [...mine, { key: "divider", divider: true }, ...more] : mine;
  }, [feed, suggested]);

  const refresh = useCallback(async () => { setRefreshing(true); await syncFeed({ cityId: cityId ?? DEFAULTS.cityId }); setRefreshing(false); }, [cityId]);
  const compose = () => router.navigate(me || !API.enabled ? ROUTES.compose : ROUTES.myPublicProfile);
  const renderItem = useCallback(({ item }: { item: Row }) => (item.post
    ? <PostCard post={item.post} />
    : <View style={{ paddingHorizontal: S.md, paddingTop: S.md, paddingBottom: S.xs }}><SectionTitle title={t("feed.suggested")} /></View>), [t]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <Gradient fill name="canvas" direction="vertical" />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <HeaderBar
          title={t("feed.title")}
          right={(
            <>
              <IconButton icon="add" label={t("feed.newPost")} onPress={compose} />
              <IconButton icon="notifications-outline" label={t("feed.activity")} dot={unread > 0} onPress={() => openSheet({ kind: "activity" })} />
            </>
          )}
        />
        <FlatList
          data={ready ? rows : []}
          keyExtractor={(row) => row.key}
          renderItem={renderItem}
          ItemSeparatorComponent={Gap}
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          contentContainerStyle={{ paddingBottom: bottomSpace }}
          ListHeaderComponent={(
            <View style={{ paddingBottom: S.sm }}>
              <StoriesBar />
              {followsNone && ready ? (
                // A temple's posts reach only its followers, so someone who follows none is shown how to start.
                <Card variant="warm" style={{ gap: S.sm, marginHorizontal: S.md, marginTop: S.xs }}>
                  <AppText tone="secondary">{t("feed.followPrompt")}</AppText>
                  <Button label={t("feed.findTemples")} variant="secondary" onPress={() => router.navigate(ROUTES.temples)} />
                </Card>
              ) : null}
            </View>
          )}
          ListEmptyComponent={ready
            ? <AppText tone="secondary" style={{ textAlign: "center", padding: S.lg }}>{t("feed.empty")}</AppText>
            : <View style={{ gap: S.sm }}><PostCardSkeleton /><PostCardSkeleton /></View>}
        />
      </SafeAreaView>
    </View>
  );
}
