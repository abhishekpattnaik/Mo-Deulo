import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard, RefreshControl, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import type { Post, PublicProfile, SearchResult } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { API, DEFAULTS, EXPLORE, readSearch, SOCIAL } from "@/config";
import { useTemples } from "@/core/catalog";
import type { IconName } from "@/core/feature";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { fetchExplore, fetchSearch, fetchTagPosts, findPeople, PersonRow, PersonRowSkeleton, PostGrid, PostGridSkeleton, usePostsVersion } from "@/core/social";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { textStyle } from "@/core/theme/typography";
import { AppText, Gradient, HeaderBar, Notice, Pill, PressableScale, SectionTitle, Segmented, useBottomSpace } from "@/core/ui";
import { TempleRow } from "./components/TempleRow";
import { clearSearches, forgetSearch, rememberSearch, useRecentSearches } from "./data";

const S = tokens.spacing;
const BAR_HEIGHT = 46;
const ICON = 20;
const TAG_TILE = 40;
type PillKey = (typeof EXPLORE.pills)[number];
type TabKey = (typeof EXPLORE.resultTabs)[number];
const PILL_ICONS: Record<PillKey, IconName> = {
  for_you: "sparkles-outline", darshan: "videocam-outline", festivals: "flower-outline", prasad: "restaurant-outline", shlokas: "book-outline", pandits: "ribbon-outline", temples: "business-outline",
};
const isCategory = (key: PillKey) => (SOCIAL.categories as readonly string[]).includes(key);
const pad = { paddingHorizontal: S.md } as const;

type Loaded<T> = { key: string; value: T | "failed" } | null;
/** Fetches when `key` changes, a moment after it stops changing. Null while loading. */
function useFetched<T>(key: string | null, load: () => Promise<T>, delayMs = 0, version = 0) {
  const [state, setState] = useState<Loaded<T>>(null);
  useEffect(() => {
    if (key === null) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      load().then((value) => { if (!cancelled) setState({ key, value }); }).catch(() => { if (!cancelled) setState({ key, value: "failed" }); });
    }, delayMs);
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);
  return key !== null && state?.key === key ? state.value : null;
}

const Rows = ({ count = 5 }: { count?: number }) => <View style={pad}>{Array.from({ length: count }, (_, i) => <PersonRowSkeleton key={i} />)}</View>;
const Empty = ({ text }: { text: string }) => <AppText tone="secondary" style={{ textAlign: "center", padding: S.lg }}>{text}</AppText>;

function TagRow({ tag, count, onPress }: { tag: string; count: number; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors, accent } = useTheme();
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingVertical: S.sm }}>
      <View style={{ width: TAG_TILE, height: TAG_TILE, borderRadius: TAG_TILE / 2, alignItems: "center", justifyContent: "center", backgroundColor: accent.accent_soft_bg, borderWidth: 1, borderColor: accent.accent_border }}>
        <AppText variant="title_md" tone="accent">#</AppText>
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="label">#{tag}</AppText>
        <AppText variant="caption" tone="muted">{t("explore.tagPosts", { count })}</AppText>
      </View>
      <Ionicons name="chevron-forward" size={ICON - 2} color={colors.text_muted} />
    </PressableScale>
  );
}

/** What a search found, behind the tabs Top, Accounts, Temples and Tags. */
function Results({ query, found, tagPosts, onTag }: { query: string; found: SearchResult | "failed" | null; tagPosts: Post[] | "failed" | null; onTag: (tag: string) => void }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<TabKey>("top");
  const tabs = EXPLORE.resultTabs.map((key) => ({ key, label: t(`explore.tabs.${key}`) }));
  if (found === "failed") return <View style={pad}><Notice tone="error" text={t("explore.loadFailed")} /></View>;
  const top = tab === "top";
  const accounts = found?.accounts ?? [];
  const temples = found?.temples ?? [];
  const tags = found?.tags ?? [];
  // A search for "#tag" shows every post with that tag; any other search shows posts that mention the words.
  const posts = query.startsWith("#") && Array.isArray(tagPosts) ? tagPosts : found?.posts ?? [];
  const nothing = found && accounts.length + temples.length + tags.length + posts.length === 0;
  const cut = <T,>(list: T[]) => (top ? list.slice(0, EXPLORE.topCount) : list);
  return (
    <View style={{ gap: S.sm }}>
      <View style={pad}><Segmented options={tabs} value={tab} onChange={setTab} /></View>
      {!found ? <><Rows count={3} /><PostGridSkeleton tiles={6} /></> : nothing ? <Empty text={t("explore.nothing", { query })} /> : (
        <>
          {(top || tab === "accounts") && accounts.length > 0 ? (
            <View style={pad}>
              {top ? <SectionTitle title={t("explore.accounts")} /> : null}
              {cut(accounts).map((p) => <PersonRow key={p.id} person={p} note={p.verified ? t("explore.verifiedPandit") : undefined} />)}
            </View>
          ) : null}
          {(top || tab === "temples") && temples.length > 0 ? (
            <View style={pad}>
              {top ? <SectionTitle title={t("explore.temples")} /> : null}
              {cut(temples).map((temple) => <TempleRow key={temple.id} temple={temple} />)}
            </View>
          ) : null}
          {(top || tab === "tags") && tags.length > 0 ? (
            <View style={pad}>
              {top ? <SectionTitle title={t("explore.tags")} /> : null}
              {cut(tags).map((tag) => <TagRow key={tag.tag} tag={tag.tag} count={tag.count} onPress={() => onTag(tag.tag)} />)}
            </View>
          ) : null}
          {!top && { accounts, temples, tags, top: [] }[tab].length === 0 ? <Empty text={t("explore.nothing", { query })} /> : null}
          {top && posts.length > 0 ? (
            <View style={{ gap: S.sm }}>
              <View style={pad}><SectionTitle title={t("explore.posts")} /></View>
              <PostGrid posts={posts} title={query} />
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

/**
 * The Search tab. With nothing typed it is Explore: pills to filter by, and
 * a grid of posts ranked for the devotee by the server. Typing searches
 * temples, pandits, devotees and hashtags a moment after the typing stops.
 */
export function SearchScreen({ query: asked, askedAt }: { query?: string; askedAt?: string }) {
  const { t } = useTranslation();
  const { colors, accent } = useTheme();
  const { locale, cityId } = usePrefs();
  const bottomSpace = useBottomSpace();
  const field = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [pill, setPill] = useState<PillKey>("for_you");
  const [showPills, setShowPills] = useState(true);
  const [hint, setHint] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const recent = useRecentSearches();
  const temples = useTemples();
  const version = usePostsVersion();
  const city = cityId ?? DEFAULTS.cityId;

  // Another screen can ask for a search, e.g. a tapped #hashtag.
  useEffect(() => { if (asked) { const next = readSearch(asked); setText(next); void rememberSearch(next); } }, [asked, askedAt]);

  const query = text.trim();
  const searching = query.length > 0;
  const found = useFetched(searching && API.enabled ? `q:${query}` : null, () => fetchSearch(query), EXPLORE.searchDelayMs, refresh);
  const tagPosts = useFetched(searching && API.enabled && query.startsWith("#") && query.length > 1 ? `t:${query}` : null, () => fetchTagPosts(query.slice(1)), EXPLORE.searchDelayMs, refresh);
  const explored = useFetched(!searching && API.enabled && pill !== "pandits" && pill !== "temples" ? `e:${pill}:${city}` : null, () => fetchExplore(isCategory(pill) ? pill : null, city), 0, refresh + version);
  const pandits = useFetched(!searching && API.enabled && pill === "pandits" ? "pandits" : null, () => findPeople("").then((all) => all.filter((p: PublicProfile) => p.verified)), 0, refresh);

  const run = useCallback((next: string) => { setText(next); void rememberSearch(next); Keyboard.dismiss(); }, []);
  const pull = () => { setRefreshing(true); setRefresh((n) => n + 1); setTimeout(() => setRefreshing(false), 600); };
  const cancel = () => { setText(""); setFocused(false); Keyboard.dismiss(); };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <Gradient fill name="canvas" direction="vertical" />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <HeaderBar title={t(searching || focused ? "explore.title" : "explore.exploreTitle")} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingHorizontal: S.md, paddingBottom: S.sm }}>
          <View style={[{ flex: 1, height: BAR_HEIGHT, flexDirection: "row", alignItems: "center", gap: S.sm, paddingHorizontal: S.md, borderRadius: tokens.radius.pill, backgroundColor: colors.bg_surface, borderWidth: 1, borderColor: focused ? accent.accent_border : colors.border_parchment }, shadow("soft")]}>
            <Ionicons name="search" size={ICON} color={colors.text_muted} />
            <TextInput
              ref={field} value={text} onChangeText={setText} maxLength={EXPLORE.maxQueryLength}
              onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
              onSubmitEditing={() => void rememberSearch(query)}
              autoCapitalize="none" autoCorrect={false} returnKeyType="search"
              placeholder={t("explore.placeholder")} placeholderTextColor={colors.text_muted} accessibilityLabel={t("explore.placeholder")}
              style={[textStyle("body", locale), { flex: 1, color: colors.text_primary, paddingVertical: 0 }]}
            />
            {searching ? (
              <PressableScale onPress={() => setText("")} hitSlop={S.sm} accessibilityRole="button" accessibilityLabel={t("explore.clear")}>
                <Ionicons name="close-circle" size={ICON} color={colors.text_muted} />
              </PressableScale>
            ) : (
              // No speech service is connected yet: this opens the keyboard, whose own microphone dictates in the devotee's language.
              <PressableScale onPress={() => { field.current?.focus(); setHint(true); }} hitSlop={S.sm} accessibilityRole="button" accessibilityLabel={t("explore.speak")}>
                <Ionicons name="mic-outline" size={ICON} color={accent.accent_primary} />
              </PressableScale>
            )}
            <PressableScale onPress={() => setShowPills((v) => !v)} hitSlop={S.sm} accessibilityRole="button" accessibilityLabel={t("explore.filters")} accessibilityState={{ expanded: showPills }}>
              <Ionicons name={showPills ? "options" : "options-outline"} size={ICON} color={showPills ? accent.accent_primary : colors.text_secondary} />
            </PressableScale>
          </View>
          {focused || searching ? (
            <PressableScale onPress={cancel} accessibilityRole="button"><AppText variant="label" tone="accent">{t("explore.cancel")}</AppText></PressableScale>
          ) : null}
        </View>
        {hint && focused && !searching ? <AppText variant="caption" tone="muted" style={[pad, { paddingBottom: S.xs }]}>{t("explore.voiceHint")}</AppText> : null}

        <ScrollView
          keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: bottomSpace, gap: S.sm }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />}
        >
          {!API.enabled ? <View style={pad}><Notice tone="info" text={t("explore.needsServer")} /></View> : searching ? (
            <Results query={query} found={found} tagPosts={tagPosts} onTag={(tag) => run(`#${tag}`)} />
          ) : focused ? (
            <View style={pad}>
              {recent.length === 0 ? <Empty text={t("explore.noRecent")} /> : (
                <>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <AppText variant="label" style={{ flex: 1 }}>{t("explore.recent")}</AppText>
                    <PressableScale onPress={clearSearches} accessibilityRole="button" hitSlop={S.sm}><AppText variant="caption" tone="accent">{t("explore.clearRecent")}</AppText></PressableScale>
                  </View>
                  {recent.map((past) => (
                    <View key={past} style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingVertical: S.sm }}>
                      <PressableScale onPress={() => run(past)} accessibilityRole="button" style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: S.sm }}>
                        <Ionicons name="time-outline" size={ICON} color={colors.text_muted} />
                        <AppText style={{ flex: 1 }} numberOfLines={1}>{past}</AppText>
                      </PressableScale>
                      <PressableScale onPress={() => forgetSearch(past)} hitSlop={S.sm} accessibilityRole="button" accessibilityLabel={t("explore.clear")}>
                        <Ionicons name="close" size={ICON - 2} color={colors.text_muted} />
                      </PressableScale>
                    </View>
                  ))}
                </>
              )}
            </View>
          ) : (
            <>
              {showPills ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: S.md, gap: S.sm, paddingVertical: S.xxs }}>
                  {EXPLORE.pills.map((key) => <Pill key={key} icon={PILL_ICONS[key]} label={t(`explore.pills.${key}`)} selected={pill === key} onPress={() => setPill(key)} />)}
                </ScrollView>
              ) : null}
              {pill === "temples" ? (
                <View style={pad}>{temples.map((temple) => <TempleRow key={temple.id} temple={temple} />)}</View>
              ) : pill === "pandits" ? (
                pandits === null ? <Rows /> : pandits === "failed" ? <View style={pad}><Notice tone="error" text={t("explore.loadFailed")} /></View>
                  : pandits.length === 0 ? <Empty text={t("explore.noPandits")} />
                  : <View style={pad}>{pandits.map((p) => <PersonRow key={p.id} person={p} note={t("explore.verifiedPandit")} />)}</View>
              ) : explored === null ? <PostGridSkeleton /> : explored === "failed" ? <View style={pad}><Notice tone="error" text={t("explore.loadFailed")} /></View>
                : explored.length === 0 ? <Empty text={t("explore.emptyExplore")} />
                : <PostGrid posts={explored} title={t(`explore.pills.${pill}`)} />}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
