import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { Post } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { API, PROFILE_PAGES } from "@/config";
import type { Segment } from "@/core/feature";
import { fetchSaved, PostCard, PostGrid, PostGridSkeleton, useSavedVersion } from "@/core/social";
import { AppText, IconTabs } from "@/core/ui";

const S = tokens.spacing;
const [GRID, LIST, SAVED] = PROFILE_PAGES;
const SKELETON_TILES = 9;

const Empty = ({ text }: { text: string }) => <AppText tone="secondary" style={{ textAlign: "center", padding: S.xl }}>{text}</AppText>;

/** The devotee's saved posts: private, fetched when the tab is opened and again whenever something is saved or unsaved. */
function Saved({ title }: { title: string }) {
  const { t } = useTranslation();
  const version = useSavedVersion();
  const [posts, setPosts] = useState<Post[] | null>(null);
  useEffect(() => {
    if (!API.enabled) { setPosts([]); return; }
    let cancelled = false;
    fetchSaved().then((list) => { if (!cancelled) setPosts(list); }).catch(() => { if (!cancelled) setPosts([]); });
    return () => { cancelled = true; };
  }, [version]);
  if (!posts) return <PostGridSkeleton tiles={SKELETON_TILES} />;
  return posts.length === 0 ? <Empty text={t("social.noSaved")} /> : <PostGrid posts={posts} title={title} />;
}

interface Props {
  /** The page's posts, or null while they load. */
  posts: Post[] | null;
  title: string;
  /** The devotee's own page also has Saved, and whatever tabs other features add (My Bookings). */
  own?: boolean;
  extraTabs?: Segment[];
  emptyText: string;
}

/**
 * The icon tabs of a profile and what is behind them: the posts as a grid,
 * the same posts as a list, and on one's own page Saved and any added tabs.
 */
export function ProfilePosts({ posts, title, own, extraTabs = [], emptyText }: Props) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<string>(GRID);
  const options = [
    { key: GRID, icon: "grid-outline" as const, iconActive: "grid" as const, label: t("social.tabGrid") },
    { key: LIST, icon: "list-outline" as const, iconActive: "list" as const, label: t("social.tabList") },
    ...(own ? [{ key: SAVED, icon: "bookmark-outline" as const, iconActive: "bookmark" as const, label: t("social.tabSaved") }] : []),
    ...(own ? extraTabs.map((s) => ({ key: s.key, icon: s.icon ?? ("ellipse-outline" as const), iconActive: s.iconActive ?? s.icon ?? ("ellipse" as const), label: t(s.labelKey) })) : []),
  ];
  const Extra = extraTabs.find((s) => s.key === tab)?.Component;
  return (
    <View>
      <IconTabs options={options} value={tab} onChange={setTab} />
      {Extra ? <Extra /> : tab === SAVED ? <Saved title={t("social.tabSaved")} /> : posts === null ? <PostGridSkeleton tiles={SKELETON_TILES} />
        : posts.length === 0 ? <Empty text={emptyText} />
        : tab === LIST ? <View style={{ gap: S.sm, paddingTop: S.sm }}>{posts.map((post) => <PostCard key={post.id} post={post} />)}</View>
        : <PostGrid posts={posts} title={title} />}
    </View>
  );
}
