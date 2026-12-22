import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, FlatList, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import type { ActivityItem, Comment, PersonSummary, Post } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { DARSHAN, ROUTES, SOCIAL } from "@/config";
import { setFollowing, useIsFollowing, useLocalized } from "@/core/catalog";
import type { IconName } from "@/core/feature";
import { useRelativeTime } from "@/core/format";
import { tap } from "@/core/haptics";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { textStyle } from "@/core/theme/typography";
import { AppText, Button, PressableScale, Sheet } from "@/core/ui";
import { Avatar } from "./Avatar";
import { copyPostLink, sharePost } from "./link";
import { PersonRow, PersonRowSkeleton } from "./PersonRow";
import {
  addComment, closeSheet, deleteComment, deletePost, fetchActivity, fetchComments, fetchConnections, fetchLikers, markActivityRead, reportPost, setFollowingPerson,
  useIsFollowingPerson, useMyPublicProfile, useOpenSheet, type OpenSheet,
} from "./state";

const S = tokens.spacing;
const C = tokens.colors;
const LIST_HEIGHT = 0.72;
const SEND = 40;
const ROW_ICON = 22;
const ACTIVITY_ICON = 36;
const SKELETON_ROWS = 6;
const pad = { paddingHorizontal: S.md, paddingBottom: S.md } as const;

/** Loads a list when a sheet opens. `null` while loading, `"failed"` if it could not be fetched. */
function useLoaded<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<{ key: string; value: T | "failed" } | null>(null);
  useEffect(() => {
    let cancelled = false;
    load().then((value) => { if (!cancelled) setState({ key, value }); }).catch(() => { if (!cancelled) setState({ key, value: "failed" }); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const value = state?.key === key ? state.value : null;
  return [value, (next: T) => setState({ key, value: next })] as const;
}

function Skeletons() {
  return <View style={pad}>{Array.from({ length: SKELETON_ROWS }, (_, i) => <PersonRowSkeleton key={i} />)}</View>;
}
const Empty = ({ text }: { text: string }) => <AppText tone="secondary" style={{ textAlign: "center", padding: S.lg }}>{text}</AppText>;

// ---- Comments ----

function Comments({ post, visible }: { post: Post; visible: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const ago = useRelativeTime();
  const { colors, accent } = useTheme();
  const { locale } = usePrefs();
  const me = useMyPublicProfile();
  const [loaded, setLoaded] = useLoaded(() => fetchComments(post.id), post.id);
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  const list = useRef<FlatList<Comment>>(null);
  const comments = Array.isArray(loaded) ? loaded : [];

  const send = async () => {
    const body = text.trim();
    if (!body || !me) return;
    // The comment appears at once, marked as sending; the server's copy replaces it, or it is taken away again.
    const pending: Comment = { id: `pending-${Date.now()}`, body, created_at: new Date().toISOString(), mine: true, author: { id: me.id, display_name: me.display_name, username: me.username, avatar_url: me.avatar_url } };
    setLoaded([...comments, pending]);
    setText("");
    setFailed(false);
    tap();
    try {
      const saved = await addComment(post, body);
      setLoaded([...comments, saved]);
    } catch {
      setLoaded(comments);
      setText(body);
      setFailed(true);
    }
  };
  const remove = (comment: Comment) => Alert.alert(t("post.deleteCommentTitle"), undefined, [
    { text: t("social.cancel"), style: "cancel" },
    { text: t("social.delete"), style: "destructive", onPress: () => {
      const before = comments;
      setLoaded(comments.filter((c) => c.id !== comment.id));
      deleteComment(post, comment.id).catch(() => { setLoaded(before); setFailed(true); });
    } },
  ]);

  const footer = me ? (
    <View style={{ paddingHorizontal: S.md, paddingTop: S.sm, gap: S.xs, borderTopWidth: 1, borderColor: colors.border_parchment }}>
      {failed ? <AppText variant="caption" tone="error">{t("social.failed")}</AppText> : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
        <Avatar name={me.display_name} url={me.avatar_url} size={SOCIAL.avatarSmallSize} />
        <TextInput
          value={text} onChangeText={setText} maxLength={SOCIAL.commentMaxLength} multiline
          placeholder={t("post.addComment")} placeholderTextColor={colors.text_muted} accessibilityLabel={t("post.addComment")}
          style={[textStyle("body", locale), { flex: 1, minHeight: SEND, maxHeight: SEND * 2.5, borderWidth: 1, borderColor: colors.border_default, borderRadius: tokens.radius.card, backgroundColor: colors.bg_surface, color: colors.text_primary, paddingHorizontal: S.md, paddingTop: S.sm, paddingBottom: S.sm }]}
        />
        <PressableScale
          onPress={() => void send()} disabled={!text.trim()} accessibilityRole="button" accessibilityLabel={t("post.send")}
          style={{ width: SEND, height: SEND, borderRadius: SEND / 2, alignItems: "center", justifyContent: "center", backgroundColor: accent.accent_primary, opacity: text.trim() ? 1 : 0.45 }}
        >
          <Ionicons name="arrow-up" size={S.md + S.xs} color={accent.on_accent_text} />
        </PressableScale>
      </View>
    </View>
  ) : (
    <View style={{ paddingHorizontal: S.md, paddingTop: S.sm, gap: S.sm, borderTopWidth: 1, borderColor: colors.border_parchment }}>
      <AppText variant="caption" tone="secondary">{t("post.commentNeedsProfile")}</AppText>
      <Button label={t("post.createProfile")} onPress={() => { closeSheet(); router.navigate(ROUTES.myPublicProfile); }} />
    </View>
  );

  return (
    <Sheet visible={visible} onClose={closeSheet} title={t("post.comments")} heightFraction={LIST_HEIGHT} footer={footer}>
      {loaded === null ? <Skeletons /> : loaded === "failed" ? <Empty text={t("post.loadFailed")} /> : (
        <FlatList
          ref={list} data={comments} keyExtractor={(c) => c.id} keyboardShouldPersistTaps="handled" contentContainerStyle={pad}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={<Empty text={t("post.noComments")} />}
          renderItem={({ item }) => (
            <View style={{ flexDirection: "row", gap: S.sm, paddingVertical: S.sm, opacity: item.id.startsWith("pending-") ? 0.5 : 1 }}>
              <Avatar name={item.author.display_name} url={item.author.avatar_url} size={SOCIAL.avatarSmallSize} />
              <View style={{ flex: 1, gap: S.xxs }}>
                <AppText><AppText variant="label">{item.author.display_name}  </AppText>{item.body}</AppText>
                <AppText variant="caption" tone="muted">{ago(item.created_at)}</AppText>
              </View>
              {item.mine && !item.id.startsWith("pending-") ? (
                <PressableScale onPress={() => remove(item)} hitSlop={S.sm} accessibilityRole="button" accessibilityLabel={t("social.delete")}>
                  <Ionicons name="trash-outline" size={S.md + S.xxs} color={colors.text_muted} />
                </PressableScale>
              ) : null}
            </View>
          )}
        />
      )}
    </Sheet>
  );
}

// ---- Lists of people: who liked a post, followers, following ----

function People({ title, load, loadKey, searchable, visible }: { title: string; load: () => Promise<PersonSummary[]>; loadKey: string; searchable?: boolean; visible: boolean }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { locale } = usePrefs();
  const [loaded] = useLoaded(load, loadKey);
  const [search, setSearch] = useState("");
  const people = useMemo(() => {
    const all = Array.isArray(loaded) ? loaded : [];
    const q = search.trim().toLowerCase().replace(/^@/, "");
    return q ? all.filter((p) => p.display_name.toLowerCase().includes(q) || (p.username ?? "").includes(q)) : all;
  }, [loaded, search]);
  return (
    <Sheet visible={visible} onClose={closeSheet} title={title} heightFraction={LIST_HEIGHT}>
      {searchable ? (
        <View style={{ paddingHorizontal: S.md, paddingBottom: S.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, borderWidth: 1, borderColor: colors.border_parchment, borderRadius: tokens.radius.pill, backgroundColor: colors.bg_surface, paddingHorizontal: S.md }}>
            <Ionicons name="search" size={S.md + S.xxs} color={colors.text_muted} />
            <TextInput
              value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false}
              placeholder={t("people.search")} placeholderTextColor={colors.text_muted} accessibilityLabel={t("people.search")}
              style={[textStyle("body", locale), { flex: 1, minHeight: SEND, color: colors.text_primary }]}
            />
          </View>
        </View>
      ) : null}
      {loaded === null ? <Skeletons /> : loaded === "failed" ? <Empty text={t("post.loadFailed")} /> : (
        <FlatList
          data={people} keyExtractor={(p) => p.id} keyboardShouldPersistTaps="handled" contentContainerStyle={pad}
          ListEmptyComponent={<Empty text={t("people.none")} />}
          renderItem={({ item }) => <PersonRow person={item} />}
        />
      )}
    </Sheet>
  );
}

// ---- Activity ----

const ACTIVITY_ICONS: Record<ActivityItem["kind"], IconName> = {
  like: "heart", comment: "chatbubble", follow: "person-add", temple_live: "videocam", pandit_approved: "checkmark-circle", pandit_rejected: "close-circle",
};

function Activity({ visible }: { visible: boolean }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const ago = useRelativeTime();
  const { colors, accent } = useTheme();
  // Opening the list is what marks it read. It is fetched first, so the rows still show which were new.
  const [loaded] = useLoaded(async () => { const activity = await fetchActivity(); void markActivityRead(); return activity; }, "activity");

  const open = (item: ActivityItem) => {
    closeSheet();
    if (item.kind === "temple_live" && item.temple_id) router.navigate({ pathname: ROUTES.darshan, params: { [DARSHAN.templeParam]: item.temple_id, [DARSHAN.openedAtParam]: String(Date.now()) } });
    else if (item.kind === "pandit_approved" || item.kind === "pandit_rejected") router.navigate(ROUTES.pandit);
    else if (item.post_id) router.navigate({ pathname: ROUTES.post, params: { postId: item.post_id } });
    else if (item.actor) router.navigate({ pathname: ROUTES.person, params: { userId: item.actor.id } });
  };
  const items = loaded && loaded !== "failed" ? loaded.items : [];
  return (
    <Sheet visible={visible} onClose={closeSheet} title={t("activity.title")} heightFraction={LIST_HEIGHT}>
      {loaded === null ? <Skeletons /> : loaded === "failed" ? <Empty text={t("post.loadFailed")} /> : (
        <FlatList
          data={items} keyExtractor={(i) => i.id} contentContainerStyle={pad}
          ListEmptyComponent={<Empty text={t("activity.empty")} />}
          renderItem={({ item }) => {
            const who = item.actor?.display_name ?? (item.temple_name ? loc(item.temple_name) : t("app.name"));
            return (
              <PressableScale onPress={() => open(item)} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingVertical: S.sm }}>
                {item.actor ? <Avatar name={item.actor.display_name} url={item.actor.avatar_url} /> : (
                  <View style={{ width: SOCIAL.avatarSize, height: SOCIAL.avatarSize, borderRadius: SOCIAL.avatarSize / 2, alignItems: "center", justifyContent: "center", backgroundColor: item.kind === "temple_live" ? C.status_error_soft : accent.accent_soft_bg }}>
                    <Ionicons name={ACTIVITY_ICONS[item.kind]} size={ACTIVITY_ICON / 2} color={item.kind === "temple_live" ? C.status_live : accent.accent_primary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <AppText><AppText variant="label">{who}  </AppText>{t(`activity.kinds.${item.kind}`)}</AppText>
                  <AppText variant="caption" tone="muted">{ago(item.created_at)}</AppText>
                </View>
                {item.unread ? <View style={{ width: S.sm, height: S.sm, borderRadius: S.xs, backgroundColor: C.verified }} /> : <Ionicons name={ACTIVITY_ICONS[item.kind]} size={S.md} color={colors.border_default} />}
              </PressableScale>
            );
          }}
        />
      )}
    </Sheet>
  );
}

// ---- A post's menu ----

function MenuRow({ icon, label, danger, onPress }: { icon: IconName; label: string; danger?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: S.md, paddingVertical: S.md - S.xxs, borderBottomWidth: 1, borderColor: colors.border_parchment }}>
      <Ionicons name={icon} size={ROW_ICON} color={danger ? colors.status_error : colors.text_primary} />
      <AppText tone={danger ? "error" : "primary"} style={{ flex: 1 }}>{label}</AppText>
    </PressableScale>
  );
}

function PostMenu({ post, visible }: { post: Post; visible: boolean }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const [note, setNote] = useState<string | null>(null);
  const followsPerson = useIsFollowingPerson(post.author.kind === "devotee" ? post.author.id : undefined);
  const followsTemple = useIsFollowing(post.author.kind === "temple" ? post.author.id : undefined);
  const name = post.author.kind === "devotee" ? post.author.display_name : loc(post.author.name);
  const text = post.title ? loc(post.title) : loc(post.caption);
  const done = (message: string) => { setNote(message); setTimeout(closeSheet, 900); };
  const confirm = (title: string, body: string, label: string, action: () => Promise<unknown>, after: string) => Alert.alert(title, body, [
    { text: t("social.cancel"), style: "cancel" },
    { text: label, style: "destructive", onPress: () => { action().then(() => done(after)).catch(() => setNote(t("social.failed"))); } },
  ]);
  return (
    <Sheet visible={visible} onClose={closeSheet}>
      <View style={{ paddingHorizontal: S.md, paddingBottom: S.sm }}>
        {note ? <AppText variant="label" tone="accent" style={{ paddingVertical: S.sm, textAlign: "center" }}>{note}</AppText> : null}
        <MenuRow icon="link-outline" label={t("post.copyLink")} onPress={() => void copyPostLink(post.id).then((ok) => done(t(ok ? "post.linkCopied" : "social.failed")))} />
        <MenuRow icon="paper-plane-outline" label={t("common.share")} onPress={() => { closeSheet(); void sharePost(post.id, name, text); }} />
        {followsPerson ? <MenuRow icon="person-remove-outline" label={t("post.unfollow", { name })} onPress={() => void setFollowingPerson(post.author.id, false).then((ok) => done(t(ok ? "post.unfollowed" : "social.failed")))} /> : null}
        {followsTemple ? <MenuRow icon="remove-circle-outline" label={t("post.unfollow", { name })} onPress={() => void setFollowing(post.author.id, false).then((ok) => done(t(ok ? "post.unfollowed" : "social.failed")))} /> : null}
        {post.mine ? (
          <MenuRow danger icon="trash-outline" label={t("post.delete")} onPress={() => confirm(t("social.deleteTitle"), t("social.deleteBody"), t("social.delete"), () => deletePost(post.id), t("post.deleted"))} />
        ) : post.type === "devotee" ? (
          <MenuRow danger icon="flag-outline" label={t("social.report")} onPress={() => confirm(t("social.reportTitle"), t("social.reportBody"), t("social.report"), () => reportPost(post.id), t("social.reported"))} />
        ) : null}
      </View>
    </Sheet>
  );
}

function Opened({ sheet, visible }: { sheet: OpenSheet; visible: boolean }) {
  const { t } = useTranslation();
  switch (sheet.kind) {
    case "comments": return <Comments visible={visible} post={sheet.post} />;
    case "likers": return <People visible={visible} title={t("post.likedBy")} load={() => fetchLikers(sheet.post.id)} loadKey={`likers-${sheet.post.id}`} />;
    case "people": return <People visible={visible} searchable title={t(`people.${sheet.which}`)} load={() => fetchConnections(sheet.userId, sheet.which)} loadKey={`${sheet.which}-${sheet.userId}`} />;
    case "activity": return <Activity visible={visible} />;
    case "menu": return <PostMenu visible={visible} post={sheet.post} />;
  }
}

const keyOf = (sheet: OpenSheet) => `${sheet.kind}-${"post" in sheet ? sheet.post.id : "userId" in sheet ? `${sheet.userId}-${sheet.which}` : ""}`;

/**
 * Draws whichever sheet is open: comments, who liked a post, followers,
 * activity, or a post's menu. Mounted once above every screen, so a post card
 * anywhere can open one. The last sheet stays drawn while it slides away.
 */
export function SocialSheets() {
  const open = useOpenSheet();
  const [last, setLast] = useState<OpenSheet | null>(open);
  useEffect(() => { if (open) setLast(open); }, [open]);
  const shown = open ?? last;
  return shown ? <Opened key={keyOf(shown)} sheet={shown} visible={open !== null} /> : null;
}
