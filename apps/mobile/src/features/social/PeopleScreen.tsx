import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { PublicProfile } from "@modeula/shared-types";
import { API, EXPLORE, SOCIAL } from "@/config";
import { findPeople, PersonRow, PersonRowSkeleton, useFollowingPeople } from "@/core/social";
import { AppText, Field, Notice, Screen, ScreenHeader } from "@/core/ui";

/** Devotees who have a public profile, to find by name or @username and follow. */
export function PeopleScreen() {
  const { t } = useTranslation();
  const following = useFollowingPeople();
  const [search, setSearch] = useState("");
  const [result, setResult] = useState<{ for: string; people: PublicProfile[] } | null>(null);
  const [failed, setFailed] = useState(false);

  // The list is fetched a moment after typing stops, and again when a follow changes the counts.
  useEffect(() => {
    if (!API.enabled) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      findPeople(search.trim())
        .then((people) => { if (!cancelled) { setResult({ for: search, people }); setFailed(false); } })
        .catch(() => { if (!cancelled) setFailed(true); });
    }, EXPLORE.searchDelayMs);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [search, following]);

  return (
    <Screen header={<ScreenHeader title={t("social.peopleTitle")} />} scrollProps={{ keyboardShouldPersistTaps: "handled" }}>
      {!API.enabled ? <Notice tone="info" text={t("social.needsServer")} /> : null}
      <Field label={t("social.search")} value={search} onChangeText={setSearch} maxLength={SOCIAL.displayNameMaxLength} autoCapitalize="none" returnKeyType="search" />
      {failed ? <Notice tone="error" text={t("social.loadFailed")} /> : null}
      {API.enabled && !result && !failed ? <View>{Array.from({ length: 5 }, (_, i) => <PersonRowSkeleton key={i} />)}</View> : null}
      {result && result.people.length === 0 ? <AppText tone="secondary">{t(search.trim() ? "social.noneFound" : "social.noneYet")}</AppText> : null}
      <View>{result?.people.map((p) => <PersonRow key={p.id} person={p} note={t("social.followerCount", { count: p.follower_count })} />)}</View>
    </Screen>
  );
}
