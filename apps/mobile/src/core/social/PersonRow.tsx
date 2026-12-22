import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import type { PersonSummary } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES, SOCIAL } from "@/config";
import { AppText, PressableScale, Skeleton } from "@/core/ui";
import { Avatar, VerifiedBadge } from "./Avatar";
import { FollowPill } from "./FollowPill";
import { closeSheet } from "./state";

const S = tokens.spacing;

/** One devotee in a list: picture, name, @username, and a Follow pill unless it is the viewer. Tapping opens their page. */
export const PersonRow = React.memo(function PersonRow({ person, note }: { person: PersonSummary; note?: string }) {
  const router = useRouter();
  const open = () => { closeSheet(); router.navigate({ pathname: ROUTES.person, params: { userId: person.id } }); };
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingVertical: S.sm }}>
      <PressableScale onPress={open} accessibilityRole="button" accessibilityLabel={person.display_name} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: S.sm }}>
        <Avatar name={person.display_name} url={person.avatar_url} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.xs }}>
            <AppText variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>{person.display_name}</AppText>
            {person.verified ? <VerifiedBadge /> : null}
          </View>
          <AppText variant="caption" tone="muted" numberOfLines={1}>{[person.username ? `@${person.username}` : null, note].filter(Boolean).join(" · ")}</AppText>
        </View>
      </PressableScale>
      {person.is_me ? null : <FollowPill userId={person.id} />}
    </View>
  );
});

export const PersonRowSkeleton = React.memo(function PersonRowSkeleton() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingVertical: S.sm }}>
      <Skeleton width={SOCIAL.avatarSize} height={SOCIAL.avatarSize} radius={SOCIAL.avatarSize / 2} />
      <View style={{ flex: 1, gap: S.xs }}>
        <Skeleton width="50%" height={12} />
        <Skeleton width="30%" height={10} />
      </View>
      <Skeleton width={84} height={32} radius={tokens.radius.pill} />
    </View>
  );
});
