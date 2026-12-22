import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { PublicProfile } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { SOCIAL } from "@/config";
import { cityById, useLocalized } from "@/core/catalog";
import { formatCount } from "@/core/format";
import { Avatar, openSheet, VerifiedBadge } from "@/core/social";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Pill, PressableScale, Skeleton } from "@/core/ui";

const S = tokens.spacing;
const BADGE = 26;

function Stat({ value, label, onPress }: { value: number; label: string; onPress?: () => void }) {
  const body = (
    <>
      <AppText variant="title_lg">{formatCount(value)}</AppText>
      <AppText variant="caption" tone="secondary">{label}</AppText>
    </>
  );
  const style = { flex: 1, alignItems: "center" as const };
  return onPress
    ? <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={`${value} ${label}`} style={style}>{body}</PressableScale>
    : <View style={style}>{body}</View>;
}

/**
 * The top of a public page: a large picture, three counts, then the name,
 * @username, place and bio. Followers and Following open their lists. Only
 * public fields exist on a profile, so nothing private can appear here.
 */
export function ProfileHeader({ profile }: { profile: PublicProfile }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { colors } = useTheme();
  const city = cityById(profile.city_id);
  return (
    <View style={{ paddingHorizontal: S.md, gap: S.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
        <View>
          <Avatar name={profile.display_name} url={profile.avatar_url} size={SOCIAL.avatarLargeSize} ring={profile.post_count > 0 ? "story" : "quiet"} />
          {profile.verified ? (
            <View style={{ position: "absolute", right: 0, bottom: 0, width: BADGE, height: BADGE, borderRadius: BADGE / 2, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg_canvas }}>
              <VerifiedBadge size={BADGE - 2} />
            </View>
          ) : null}
        </View>
        <View style={{ flex: 1, flexDirection: "row" }}>
          <Stat value={profile.post_count} label={t("social.posts")} />
          <Stat value={profile.follower_count} label={t("social.followers")} onPress={() => openSheet({ kind: "people", userId: profile.id, which: "followers" })} />
          <Stat value={profile.following_count} label={t("social.followingCount")} onPress={() => openSheet({ kind: "people", userId: profile.id, which: "following" })} />
        </View>
      </View>
      <View style={{ gap: S.xxs }}>
        <AppText variant="title_md">{profile.display_name}</AppText>
        <AppText variant="caption" tone="muted">@{profile.username}{profile.verified ? ` · ${t("social.verifiedPandit")}` : ""}</AppText>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
        {city ? <Pill compact icon="location-outline" label={loc(city.name)} /> : null}
        {profile.temple_count > 0 ? <Pill compact icon="business-outline" label={t("social.templesFollowed", { count: profile.temple_count })} /> : null}
        {profile.is_mock ? <Pill compact label={t("common.sample")} /> : null}
      </View>
      {profile.bio ? <AppText tone="secondary">{profile.bio}</AppText> : null}
    </View>
  );
}

export function ProfileHeaderSkeleton() {
  return (
    <View style={{ paddingHorizontal: S.md, gap: S.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
        <Skeleton width={SOCIAL.avatarLargeSize} height={SOCIAL.avatarLargeSize} radius={SOCIAL.avatarLargeSize / 2} />
        <View style={{ flex: 1, flexDirection: "row", gap: S.md }}>
          <Skeleton height={40} style={{ flex: 1 }} /><Skeleton height={40} style={{ flex: 1 }} /><Skeleton height={40} style={{ flex: 1 }} />
        </View>
      </View>
      <Skeleton width="50%" height={14} />
      <Skeleton width="30%" height={10} />
      <Skeleton width="80%" height={12} />
    </View>
  );
}
