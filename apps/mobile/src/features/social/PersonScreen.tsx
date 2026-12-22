import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { API, isFeatureEnabled, ROUTES } from "@/config";
import { fetchPerson, FollowPill, shareProfile, useIsFollowingPerson, usePostsVersion, type PersonPage } from "@/core/social";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Gradient, IconButton, Notice, PressableScale, ScreenHeader, useBottomSpace } from "@/core/ui";
import { ProfileHeader, ProfileHeaderSkeleton } from "./components/ProfileHeader";
import { ProfilePosts } from "./components/ProfilePosts";

const S = tokens.spacing;
const BUTTON = 42;
type State = { for: string; page?: PersonPage; failed?: boolean };

/**
 * One devotee's public page: what they chose to show, and their posts as a
 * grid or a list. It never shows birth details, family, Kundli or bookings:
 * the server does not send them and a public profile has no place for them.
 */
export function PersonScreen({ userId }: { userId?: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, accent } = useTheme();
  const bottomSpace = useBottomSpace();
  const following = useIsFollowingPerson(userId);
  const version = usePostsVersion();
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    if (!API.enabled || !userId) return;
    let cancelled = false;
    fetchPerson(userId)
      .then((page) => { if (!cancelled) setState({ for: userId, page }); })
      .catch(() => { if (!cancelled) setState({ for: userId, failed: true }); });
    return () => { cancelled = true; };
    // Fetched again after a follow or any change to posts, so the counts and the list stay right.
  }, [userId, following, version]);

  const current = state && state.for === userId ? state : null;
  const page = current?.page;
  const profile = page?.profile;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <Gradient fill name="canvas" direction="vertical" />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScreenHeader
          title={profile ? `@${profile.username}` : t("social.personTitle")}
          right={profile ? <IconButton icon="share-outline" label={t("social.shareProfile")} onPress={() => void shareProfile(profile.id, profile.display_name, profile.username)} /> : undefined}
        />
        <ScrollView contentContainerStyle={{ paddingBottom: bottomSpace, gap: S.md }}>
          {!API.enabled ? <View style={{ paddingHorizontal: S.md }}><Notice tone="info" text={t("social.needsServer")} /></View> : null}
          {current?.failed ? <View style={{ paddingHorizontal: S.md }}><Notice tone="error" text={t("social.personMissing")} /></View> : null}
          {API.enabled && !current ? <ProfileHeaderSkeleton /> : null}
          {profile ? (
            <>
              <ProfileHeader profile={profile} />
              <View style={{ flexDirection: "row", gap: S.sm, paddingHorizontal: S.md }}>
                {profile.is_me ? (
                  <PressableScale onPress={() => router.navigate(ROUTES.myPublicProfile)} accessibilityRole="button" style={{ flex: 1, height: BUTTON, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.button, borderWidth: 1, borderColor: colors.border_default, backgroundColor: colors.bg_surface }}>
                    <AppText variant="label">{t("social.edit")}</AppText>
                  </PressableScale>
                ) : <FollowPill wide userId={profile.id} />}
                {/* A verified pandit can be booked: the way to a seva or a home ritual. */}
                {profile.verified && !profile.is_me && isFeatureEnabled("booking") ? (
                  <PressableScale onPress={() => router.navigate(ROUTES.book)} accessibilityRole="button" style={{ flex: 1, height: BUTTON, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.button, borderWidth: 1, borderColor: accent.accent_border, backgroundColor: accent.accent_soft_bg }}>
                    <AppText variant="label" tone="accent">{t("social.book")}</AppText>
                  </PressableScale>
                ) : null}
              </View>
            </>
          ) : null}
          {current && !current.failed ? <ProfilePosts posts={page?.posts ?? null} title={profile?.display_name ?? ""} emptyText={t("social.noPosts")} /> : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
