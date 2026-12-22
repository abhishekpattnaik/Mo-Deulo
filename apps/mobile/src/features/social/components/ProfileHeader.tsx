import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { PublicProfile } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { SOCIAL } from "@/config";
import { cityById, useLocalized } from "@/core/catalog";
import { Avatar } from "@/core/social";
import { AppText } from "@/core/ui";

const S = tokens.spacing;

function Count({ value, label }: { value: number; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center" }}>
      <AppText variant="title_md">{value}</AppText>
      <AppText variant="caption" tone="secondary" style={{ textAlign: "center" }}>{label}</AppText>
    </View>
  );
}

/** The top of a public page: picture, name, city, bio and the four counts. Only public fields exist on a profile. */
export function ProfileHeader({ profile }: { profile: PublicProfile }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const city = cityById(profile.city_id);
  return (
    <View style={{ gap: S.md }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
        <Avatar name={profile.display_name} url={profile.avatar_url} size={SOCIAL.avatarLargeSize} />
        <View style={{ flex: 1, gap: S.xs }}>
          <AppText variant="title_lg">{profile.display_name}</AppText>
          {city ? <AppText tone="secondary">{loc(city.name)}</AppText> : null}
        </View>
      </View>
      {profile.bio ? <AppText tone="secondary">{profile.bio}</AppText> : null}
      <View style={{ flexDirection: "row", gap: S.sm }}>
        <Count value={profile.post_count} label={t("social.posts")} />
        <Count value={profile.follower_count} label={t("social.followers")} />
        <Count value={profile.following_count} label={t("social.followingCount")} />
        <Count value={profile.temple_count} label={t("social.temples")} />
      </View>
    </View>
  );
}
