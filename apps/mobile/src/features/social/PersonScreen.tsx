import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { API } from "@/config";
import { DevoteePostCard, PersonFollowButton, useIsFollowingPerson, usePostsVersion } from "@/core/social";
import { AppText, Card, Notice, Screen, ScreenHeader } from "@/core/ui";
import { ProfileHeader } from "./components/ProfileHeader";
import { fetchPerson, type PersonPage } from "./data";

type State = { for: string; page?: PersonPage; failed?: boolean };

/**
 * One devotee's public page: what they chose to show, and their posts. It
 * never shows birth details, family, Kundli or bookings: the server does not
 * send them and a public profile has no place for them.
 */
export function PersonScreen({ userId }: { userId?: string }) {
  const { t } = useTranslation();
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
  return (
    <Screen header={<ScreenHeader title={page?.profile.display_name ?? t("social.personTitle")} />}>
      {!API.enabled ? <Notice tone="info" text={t("social.needsServer")} /> : null}
      {current?.failed ? <Notice tone="error" text={t("social.personMissing")} /> : null}
      {API.enabled && !current ? <AppText tone="secondary">{t("social.loading")}</AppText> : null}
      {page ? (
        <>
          <Card style={{ gap: tokens.spacing.md }}>
            <ProfileHeader profile={page.profile} />
            {page.profile.is_me ? null : <PersonFollowButton userId={page.profile.id} />}
          </Card>
          {page.posts.length === 0 ? <AppText tone="secondary">{t("social.noPosts")}</AppText> : null}
          {page.posts.map((post) => <DevoteePostCard key={post.id} post={post} />)}
        </>
      ) : null}
    </Screen>
  );
}
