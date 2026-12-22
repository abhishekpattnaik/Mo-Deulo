import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { FeedItem, FeedKind, TempleFeedPost } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { DARSHAN, FEED, ROUTES } from "@/config";
import { templeById, useFollowedTemples, useLocalized } from "@/core/catalog";
import type { IconName } from "@/core/feature";
import { DevoteePostCard } from "@/core/social";
import { parseIsoDate, useDateFormat } from "@/core/format";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Button, Card, FadeIn, MockBadge, PressableScale, SectionTitle, StatusPill } from "@/core/ui";
import { useFeed } from "../data/feed";

const S = tokens.spacing;
const BADGE = 36;
const ICON = 18;

const ICONS: Record<FeedKind, IconName> = { announcement: "megaphone", festival: "calendar", shloka: "book", darshan: "videocam" };

/** Who a post is from and what kind it is, with a round icon. */
function Byline({ post }: { post: TempleFeedPost }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { accent } = useTheme();
  const temple = templeById(post.temple_id);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
      <View style={{ width: BADGE, height: BADGE, borderRadius: BADGE / 2, alignItems: "center", justifyContent: "center", backgroundColor: accent.accent_soft_bg }}>
        <Ionicons name={ICONS[post.kind]} size={ICON} color={accent.accent_primary} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="caption" tone="accent">{t(`feed.kinds.${post.kind}`)}</AppText>
        <AppText variant="caption" tone="muted">{temple ? loc(temple.name) : t("feed.platform")}</AppText>
      </View>
      {post.darshan_state === "live" ? <StatusPill label={t("feed.liveNow")} tone="error" /> : null}
    </View>
  );
}

const TemplePostCard = React.memo(function TemplePostCard({ post }: { post: TempleFeedPost }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { full } = useDateFormat();
  const [open, setOpen] = useState(false);
  const body = loc(post.body);
  // Short posts need no "Read more"; a rough length test avoids measuring the text.
  const long = body.length > FEED.collapsedLines * 40;

  if (post.kind === "shloka") {
    return (
      <Card variant="warm" style={{ gap: S.sm }}>
        <Byline post={post} />
        {post.verse ? <AppText variant="title_md" style={{ textAlign: "center" }}>{post.verse}</AppText> : null}
        <AppText tone="secondary" style={{ textAlign: "center" }}>{body}</AppText>
        {post.source ? <AppText variant="caption" tone="muted" style={{ textAlign: "center" }}>{post.source}</AppText> : null}
      </Card>
    );
  }
  return (
    <Card style={{ gap: S.sm }}>
      <Byline post={post} />
      <AppText variant="title_md">{loc(post.title)}</AppText>
      {post.event_date ? <AppText variant="caption" tone="accent">{full(parseIsoDate(post.event_date))}</AppText> : null}
      <AppText tone="secondary" numberOfLines={open || !long ? undefined : FEED.collapsedLines}>{body}</AppText>
      {long ? (
        <PressableScale onPress={() => setOpen((v) => !v)} accessibilityRole="button">
          <AppText variant="caption" tone="accent">{t(open ? "feed.less" : "feed.more")}</AppText>
        </PressableScale>
      ) : null}
      {post.kind === "darshan" ? <Button label={t("feed.watch")} variant="secondary" onPress={() => router.navigate({ pathname: ROUTES.darshan, params: post.temple_id ? { [DARSHAN.templeParam]: post.temple_id, [DARSHAN.openedAtParam]: String(Date.now()) } : {} })} /> : null}
    </Card>
  );
});

/** One entry of the feed, drawn by where it came from. */
export const FeedEntry = React.memo(function FeedEntry({ item }: { item: FeedItem }) {
  return item.type === "devotee" ? <DevoteePostCard post={item} /> : <TemplePostCard post={item} />;
});

/** The feed on Today: the newest posts from followed temples and devotees, with the way to the whole feed. */
export function FeedSection() {
  const { t } = useTranslation();
  const router = useRouter();
  const all = useFeed();
  const posts = all.slice(0, FEED.todayLimit);
  const followsNone = useFollowedTemples().length === 0;
  return (
    <View style={{ gap: S.sm }}>
      <SectionTitle title={t("feed.title")} right={posts.some((p) => p.type === "temple" && p.is_mock) ? <MockBadge /> : undefined} />
      {followsNone ? (
        // A temple's posts reach only its followers, so someone who follows none is shown how to start.
        <Card variant="warm" style={{ gap: S.sm }}>
          <AppText tone="secondary">{t("feed.followPrompt")}</AppText>
          <Button label={t("feed.findTemples")} variant="secondary" onPress={() => router.navigate(ROUTES.temples)} />
        </Card>
      ) : null}
      {posts.map((item, i) => <FadeIn key={item.id} index={i}><FeedEntry item={item} /></FadeIn>)}
      <Button label={t(all.length > posts.length ? "feed.seeAll" : "feed.openFeed")} variant="secondary" onPress={() => router.navigate(ROUTES.feed)} />
    </View>
  );
}
