import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, View, useWindowDimensions } from "react-native";
import type { Post } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { EXPLORE, ROUTES } from "@/config";
import { useLocalized } from "@/core/catalog";
import type { IconName } from "@/core/feature";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Gradient, LivePill, Mandala, PressableScale, Skeleton } from "@/core/ui";
import { setViewing } from "./state";

const S = tokens.spacing;
const C = tokens.colors;
const BADGE = 16;

const useTileSize = () => (useWindowDimensions().width - EXPLORE.gap * (EXPLORE.columns - 1)) / EXPLORE.columns;

/** The mark in a tile's corner: several pictures, a video, or a verse. */
function cornerIcon(post: Post): IconName | null {
  if (post.kind === "darshan") return "play";
  if (post.images.length > 1) return "copy";
  if (post.kind === "shloka" || post.category === "shlokas") return "book";
  return null;
}

const Tile = React.memo(function Tile({ post, size, onPress }: { post: Post; size: number; onPress: () => void }) {
  const loc = useLocalized();
  const { colors } = useTheme();
  const icon = cornerIcon(post);
  const words = post.verse ?? (post.title ? loc(post.title) : loc(post.caption));
  return (
    <PressableScale onPress={onPress} accessibilityRole="imagebutton" accessibilityLabel={words.slice(0, 80)} style={{ width: size, height: size, backgroundColor: colors.bg_subtle, overflow: "hidden" }}>
      {post.images[0] ? (
        <Image source={{ uri: post.images[0] }} resizeMode="cover" style={{ width: size, height: size }} />
      ) : (
        // A post of words: a saffron tile with the first lines, so the grid has no blanks.
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: S.sm }}>
          <Gradient fill name="shloka_tile" />
          <Mandala size={size * 1.1} style={{ position: "absolute" }} />
          <AppText variant="caption" tone="onDark" numberOfLines={5} style={{ textAlign: "center" }}>{words}</AppText>
        </View>
      )}
      {icon ? <Ionicons name={icon} size={BADGE} color={C.on_dark} style={{ position: "absolute", top: S.xs + S.xxs, right: S.xs + S.xxs, textShadowColor: C.scrim, textShadowRadius: 4 }} /> : null}
      {post.darshan_state === "live" ? <View style={{ position: "absolute", bottom: S.xs, left: S.xs }}><LivePill small /></View> : null}
    </PressableScale>
  );
});

/**
 * Posts as a grid of square tiles, three across and edge to edge. Tapping one
 * opens the same posts as a scrolling list, starting at that post.
 */
export const PostGrid = React.memo(function PostGrid({ posts, title }: { posts: Post[]; title: string }) {
  const router = useRouter();
  const size = useTileSize();
  const open = (index: number) => { setViewing({ title, posts, index }); router.navigate(ROUTES.posts); };
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: EXPLORE.gap }}>
      {posts.map((post, i) => <Tile key={post.id} post={post} size={size} onPress={() => open(i)} />)}
    </View>
  );
});

/** The grid's shape while it loads. */
export const PostGridSkeleton = React.memo(function PostGridSkeleton({ tiles = EXPLORE.skeletonTiles }: { tiles?: number }) {
  const size = useTileSize();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: EXPLORE.gap }}>
      {Array.from({ length: tiles }, (_, i) => <Skeleton key={i} width={size} height={size} radius={0} />)}
    </View>
  );
});
