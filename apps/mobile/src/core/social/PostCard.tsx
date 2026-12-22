import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from "react-native-reanimated";
import type { Post } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { DARSHAN, MOTION, ROUTES, SOCIAL } from "@/config";
import { cityById, useLocalized } from "@/core/catalog";
import type { IconName } from "@/core/feature";
import { formatCount, parseIsoDate, useDateFormat, useRelativeTime } from "@/core/format";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, LivePill, Pill, PressableScale, Skeleton } from "@/core/ui";
import { Avatar, VerifiedBadge } from "./Avatar";
import { sharePost } from "./link";
import { PostMedia, useDoubleTap, useHeartBurst } from "./PostMedia";
import { PostText } from "./PostText";
import { ShlokaFrame } from "./ShlokaFrame";
import { openSheet, setBookmarked, setLiked, usePost } from "./state";

const S = tokens.spacing;
const C = tokens.colors;
const ICON = 26;
const HIT_SLOP = 8;
const LIKE_POP = 1.3;
const FRAME_ICONS: Record<string, IconName> = { shloka: "book-outline", festival: "calendar-outline", announcement: "megaphone-outline", darshan: "videocam-outline" };

/** A button of the action bar. The icon bounces when it turns on. */
function Action({ icon, label, on, color, onPress }: { icon: IconName; label: string; on?: boolean; color: string; onPress: () => void }) {
  const scale = useSharedValue(1);
  useEffect(() => { if (on) scale.value = withSequence(withSpring(LIKE_POP, MOTION.burstSpring), withSpring(1, MOTION.burstSpring)); }, [on, scale]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <PressableScale onPress={onPress} hitSlop={HIT_SLOP} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }}>
      <Animated.View style={pop}><Ionicons name={icon} size={ICON} color={color} /></Animated.View>
    </PressableScale>
  );
}

/**
 * A post, from a devotee or a temple: who it is from, its pictures or a
 * framed card of words, the action bar, and what people said. Liking and
 * saving show at once and go back if the server refuses.
 */
export const PostCard = React.memo(function PostCard({ post: fetched }: { post: Post }) {
  const post = usePost(fetched);
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const ago = useRelativeTime();
  const { full } = useDateFormat();
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const burst = useHeartBurst();

  const run = useCallback((action: Promise<boolean>) => { void action.then((ok) => setFailed(!ok)); }, []);
  const like = useCallback(() => { burst.play(); run(setLiked(post, true)); }, [burst, run, post]);
  const frameTap = useDoubleTap(like);

  const author = post.author;
  const name = author.kind === "devotee" ? author.display_name : loc(author.name);
  const city = cityById(author.city_id);
  const place = post.type === "devotee" && post.temple_name ? loc(post.temple_name) : city ? loc(city.name) : null;
  const text = loc(post.caption);
  const title = post.title ? loc(post.title) : null;
  const live = post.darshan_state === "live";
  const openAuthor = () => {
    if (author.kind === "devotee") router.navigate({ pathname: ROUTES.person, params: { userId: author.id } });
    else if (author.kind === "temple") router.navigate({ pathname: ROUTES.templePage, params: { templeId: author.id } });
  };
  const watch = () => router.navigate({ pathname: ROUTES.darshan, params: post.temple_id ? { [DARSHAN.templeParam]: post.temple_id, [DARSHAN.openedAtParam]: String(Date.now()) } : {} });

  return (
    <View style={{ backgroundColor: colors.bg_surface, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border_parchment }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingHorizontal: S.md, paddingVertical: S.sm + S.xxs }}>
        <PressableScale onPress={openAuthor} accessibilityRole="button" accessibilityLabel={name} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: S.sm }}>
          <Avatar name={name} url={author.avatar_url} ring={live ? "live" : undefined} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: S.xs }}>
              <AppText variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>{name}</AppText>
              {author.verified ? <VerifiedBadge /> : null}
            </View>
            <AppText variant="caption" tone="muted" numberOfLines={1}>{[place, ago(post.at)].filter(Boolean).join(" · ")}</AppText>
          </View>
        </PressableScale>
        {post.is_mock ? <Pill compact label={t("common.sample")} /> : null}
        <PressableScale onPress={() => openSheet({ kind: "menu", post })} hitSlop={HIT_SLOP} accessibilityRole="button" accessibilityLabel={t("post.options")}>
          <Ionicons name="ellipsis-horizontal" size={ICON - S.xs} color={colors.text_secondary} />
        </PressableScale>
      </View>

      {post.images.length > 0 ? (
        <PostMedia images={post.images} onDoubleTap={like} label={t("post.photoBy", { name })}>
          {live ? <View style={{ position: "absolute", top: S.sm, left: S.sm }}><LivePill /></View> : null}
          {burst.heart}
        </PostMedia>
      ) : (
        <PressableScale onPress={frameTap} accessibilityRole="button" accessibilityLabel={t("post.like")}>
          <ShlokaFrame
            icon={post.kind ? FRAME_ICONS[post.kind] : undefined}
            eyebrow={post.kind ? t(`post.kinds.${post.kind}`) : post.category ? t(`post.categories.${post.category}`) : undefined}
            verse={post.verse ?? (post.kind && post.kind !== "shloka" && title ? title : undefined)}
            text={text}
            source={post.source ?? (post.event_date ? full(parseIsoDate(post.event_date)) : undefined)}
          />
          {burst.heart}
        </PressableScale>
      )}

      <View style={{ flexDirection: "row", alignItems: "center", gap: S.md, paddingHorizontal: S.md, paddingTop: S.sm + S.xxs }}>
        <Action icon={post.liked ? "heart" : "heart-outline"} label={t(post.liked ? "post.unlike" : "post.like")} on={post.liked} color={post.liked ? C.like : colors.text_primary} onPress={() => run(setLiked(post, !post.liked))} />
        <Action icon="chatbubble-outline" label={t("post.comment")} color={colors.text_primary} onPress={() => openSheet({ kind: "comments", post })} />
        <Action icon="paper-plane-outline" label={t("common.share")} color={colors.text_primary} onPress={() => void sharePost(post.id, name, title ?? text)} />
        <View style={{ flex: 1 }} />
        <Action icon={post.bookmarked ? "bookmark" : "bookmark-outline"} label={t(post.bookmarked ? "post.unsave" : "post.save")} on={post.bookmarked} color={colors.text_primary} onPress={() => run(setBookmarked(post, !post.bookmarked))} />
      </View>

      <View style={{ paddingHorizontal: S.md, paddingTop: S.sm, paddingBottom: S.md, gap: S.xs }}>
        {failed ? <AppText variant="caption" tone="error">{t("social.failed")}</AppText> : null}
        {post.like_count > 0 ? (
          <PressableScale onPress={() => openSheet({ kind: "likers", post })} accessibilityRole="button" style={{ alignSelf: "flex-start" }}>
            <AppText variant="label">{t("post.likes", { count: post.like_count, formatted: formatCount(post.like_count) })}</AppText>
          </PressableScale>
        ) : null}
        {/* With pictures, the words go here; a framed post already shows them. */}
        {post.images.length > 0 ? (
          <>
            {title ? <AppText variant="label">{title}</AppText> : null}
            {post.event_date ? <AppText variant="caption" tone="accent">{full(parseIsoDate(post.event_date))}</AppText> : null}
            <PostText name={name} text={text} />
          </>
        ) : null}
        {post.kind === "darshan" ? (
          <PressableScale onPress={watch} accessibilityRole="button" style={{ alignSelf: "flex-start" }}>
            <AppText variant="label" tone="accent">{t("post.watch")} ›</AppText>
          </PressableScale>
        ) : null}
        {post.comment_count > 0 ? (
          <PressableScale onPress={() => openSheet({ kind: "comments", post })} accessibilityRole="button" style={{ alignSelf: "flex-start" }}>
            <AppText tone="muted">{t("post.viewComments", { count: post.comment_count })}</AppText>
          </PressableScale>
        ) : null}
        {post.top_comment ? (
          <AppText numberOfLines={1}><AppText variant="label">{post.top_comment.author_name}  </AppText>{post.top_comment.body}</AppText>
        ) : null}
      </View>
    </View>
  );
});

/** The shape of a post while the feed loads. */
export const PostCardSkeleton = React.memo(function PostCardSkeleton() {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.bg_surface, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border_parchment }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, padding: S.md }}>
        <Skeleton width={SOCIAL.avatarSize} height={SOCIAL.avatarSize} radius={SOCIAL.avatarSize / 2} />
        <View style={{ flex: 1, gap: S.xs }}>
          <Skeleton width="45%" height={12} />
          <Skeleton width="30%" height={10} />
        </View>
      </View>
      <Skeleton height={undefined} radius={0} style={{ aspectRatio: SOCIAL.postImageAspectRatio }} />
      <View style={{ padding: S.md, gap: S.sm }}>
        <Skeleton width="25%" height={12} />
        <Skeleton width="90%" height={12} />
        <Skeleton width="60%" height={12} />
      </View>
    </View>
  );
});
