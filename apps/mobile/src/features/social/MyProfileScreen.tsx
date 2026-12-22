import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import type { Post } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { API, isFeatureEnabled, ROUTES } from "@/config";
import type { Segment } from "@/core/feature";
import { fetchPerson, openSheet, shareProfile, syncSocial, useMyPublicProfile, usePostsVersion, useUnreadActivity } from "@/core/social";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Button, Card, Gradient, HeaderBar, IconButton, Mandala, Notice, PressableScale, useBottomSpace } from "@/core/ui";
import { ProfileHeader } from "./components/ProfileHeader";
import { ProfilePosts } from "./components/ProfilePosts";

const S = tokens.spacing;
const BUTTON = 42;
const WATERMARK = 160;

/** One of the two buttons under the profile. */
function Action({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" style={{ flex: 1, height: BUTTON, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.button, borderWidth: 1, borderColor: colors.border_default, backgroundColor: colors.bg_surface }}>
      <AppText variant="label">{label}</AppText>
    </PressableScale>
  );
}

/**
 * The Profile tab: the devotee's own public page as others see it, with
 * tabs for their posts as a grid and a list, what they saved, and their
 * bookings. Saved posts and bookings are shown only here, to the devotee.
 *
 * Someone who has not made a public profile is invited to; their saved posts
 * and bookings are there either way.
 */
export function MyProfileScreen({ extraTabs }: { extraTabs: Segment[] }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const bottomSpace = useBottomSpace();
  const profile = useMyPublicProfile();
  const unread = useUnreadActivity();
  const version = usePostsVersion();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const myId = profile?.id;

  const load = useCallback(async () => {
    if (!API.enabled || !myId) { setPosts([]); return; }
    try { setPosts((await fetchPerson(myId)).posts); } catch { setPosts((now) => now ?? []); }
  }, [myId]);
  // The devotee's own posts, fetched again whenever one is written or deleted.
  useEffect(() => { void load(); }, [load, version]);
  const refresh = async () => { setRefreshing(true); await Promise.all([syncSocial(), load()]); setRefreshing(false); };
  const edit = () => router.navigate(ROUTES.myPublicProfile);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <Gradient fill name="canvas" direction="vertical" />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <HeaderBar
          title={profile ? `@${profile.username}` : t("tabs.profile")}
          onTitlePress={profile ? edit : undefined}
          right={(
            <>
              <IconButton icon="notifications-outline" label={t("social.activity")} dot={unread > 0} onPress={() => openSheet({ kind: "activity" })} />
              {isFeatureEnabled("settings") ? <IconButton icon="settings-outline" label={t("tabs.settings")} onPress={() => router.navigate(ROUTES.settings)} /> : null}
            </>
          )}
        />
        <ScrollView contentContainerStyle={{ paddingBottom: bottomSpace, gap: S.md }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}>
          {!API.enabled ? <View style={{ paddingHorizontal: S.md }}><Notice tone="info" text={t("social.needsServer")} /></View> : null}
          {profile ? (
            <>
              <ProfileHeader profile={profile} />
              <View style={{ flexDirection: "row", gap: S.sm, paddingHorizontal: S.md }}>
                <Action label={t("social.edit")} onPress={edit} />
                <Action label={t("social.shareProfile")} onPress={() => void shareProfile(profile.id, profile.display_name, profile.username)} />
              </View>
            </>
          ) : API.enabled ? (
            <Card variant="warm" style={{ gap: S.sm, marginHorizontal: S.md, overflow: "hidden" }}>
              <Mandala size={WATERMARK} onDark={false} style={{ position: "absolute", right: -WATERMARK / 4, top: -WATERMARK / 4 }} />
              <AppText variant="title_md">{t("social.createTitle")}</AppText>
              <AppText tone="secondary">{t("social.createHint")}</AppText>
              <Button label={t("social.createCta")} onPress={edit} />
            </Card>
          ) : null}
          <ProfilePosts own posts={profile ? posts : []} title={t("social.myPosts")} extraTabs={extraTabs} emptyText={t(profile ? "social.noPostsMine" : "social.noPostsYet")} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
