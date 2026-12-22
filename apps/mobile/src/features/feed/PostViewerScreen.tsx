import React, { useEffect, useRef, useState } from "react";
import { FlatList, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import type { Post } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { fetchPost, PostCard, PostCardSkeleton, usePostsVersion, useViewing } from "@/core/social";
import { useTheme } from "@/core/theme/ThemeProvider";
import { Gradient, Notice, ScreenHeader, useBottomSpace } from "@/core/ui";

const S = tokens.spacing;
const RETRY_MS = 80;
const Gap = () => <View style={{ height: S.sm }} />;

/**
 * Posts as a full-screen scrolling list. Opened from a grid, it shows that
 * grid's posts and starts at the one that was tapped. Opened with `postId`
 * (from a link or an item of activity), it shows that one post.
 */
export function PostViewerScreen({ postId }: { postId?: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const bottomSpace = useBottomSpace();
  const viewing = useViewing();
  const version = usePostsVersion();
  const list = useRef<FlatList<Post>>(null);
  const [single, setSingle] = useState<{ id: string; post?: Post; failed?: boolean } | null>(null);
  const [gone, setGone] = useState<string[]>([]);

  useEffect(() => {
    if (!postId) return;
    let cancelled = false;
    fetchPost(postId).then((post) => { if (!cancelled) setSingle({ id: postId, post }); }).catch(() => { if (!cancelled) setSingle({ id: postId, failed: true }); });
    return () => { cancelled = true; };
    // Fetched again when a post changes: if this one was deleted, it is no longer found.
  }, [postId, version]);

  const one = postId ? (single?.id === postId ? single : null) : null;
  const posts = postId ? (one?.post ? [one.post] : []) : (viewing?.posts ?? []).filter((p) => !gone.includes(p.id));
  const start = postId ? 0 : Math.min(viewing?.index ?? 0, Math.max(0, posts.length - 1));
  // A post deleted from here leaves the list at once; other lists fetch again on their own.
  useEffect(() => { setGone([]); }, [viewing]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <Gradient fill name="canvas" direction="vertical" />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScreenHeader title={postId ? t("feed.postTitle") : viewing?.title ?? t("feed.postTitle")} />
        {postId && !one ? <PostCardSkeleton /> : null}
        {one?.failed ? <View style={{ padding: S.md }}><Notice tone="info" text={t("feed.postGone")} /></View> : null}
        <FlatList
          ref={list}
          data={posts}
          keyExtractor={(post) => post.id}
          renderItem={({ item }) => <PostCard post={item} />}
          ItemSeparatorComponent={Gap}
          contentContainerStyle={{ paddingBottom: bottomSpace }}
          // Enough is drawn at first to reach the tapped post; the list then jumps to it.
          initialNumToRender={start + 2}
          onLayout={() => { if (start > 0) list.current?.scrollToIndex({ index: start, animated: false }); }}
          onScrollToIndexFailed={(info) => {
            list.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
            setTimeout(() => list.current?.scrollToIndex({ index: info.index, animated: false }), RETRY_MS);
          }}
        />
      </SafeAreaView>
    </View>
  );
}
