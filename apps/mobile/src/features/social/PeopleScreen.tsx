import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { PublicProfile } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { API, ROUTES, SOCIAL } from "@/config";
import { cityById, useLocalized } from "@/core/catalog";
import { Avatar, PersonFollowButton, useFollowingPeople } from "@/core/social";
import { AppText, Button, Card, Field, Notice, PressableScale, Screen, ScreenHeader } from "@/core/ui";
import { findPeople } from "./data";

const S = tokens.spacing;
const SEARCH_DELAY_MS = 350;

/** Devotees who have a public profile, to find by name and follow. */
export function PeopleScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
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
    }, SEARCH_DELAY_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [search, following]);

  return (
    <Screen header={<ScreenHeader title={t("social.peopleTitle")} />} scrollProps={{ keyboardShouldPersistTaps: "handled" }}>
      {!API.enabled ? <Notice tone="info" text={t("social.needsServer")} /> : null}
      <Button label={t("social.myProfile")} variant="secondary" onPress={() => router.navigate(ROUTES.myPublicProfile)} />
      <Field label={t("social.search")} value={search} onChangeText={setSearch} maxLength={SOCIAL.displayNameMaxLength} autoCapitalize="words" returnKeyType="search" />
      {failed ? <Notice tone="error" text={t("social.loadFailed")} /> : null}
      {result && result.people.length === 0 ? <AppText tone="secondary">{t(search.trim() ? "social.noneFound" : "social.noneYet")}</AppText> : null}
      {result?.people.map((p) => (
        <Card key={p.id} style={{ gap: S.sm }}>
          <PressableScale
            onPress={() => router.navigate({ pathname: ROUTES.person, params: { userId: p.id } })}
            accessibilityRole="button" accessibilityLabel={p.display_name}
            style={{ flexDirection: "row", alignItems: "center", gap: S.md }}
          >
            <Avatar name={p.display_name} url={p.avatar_url} />
            <View style={{ flex: 1 }}>
              <AppText>{p.display_name}</AppText>
              <AppText variant="caption" tone="secondary">
                {[cityById(p.city_id) ? loc(cityById(p.city_id)!.name) : null, t("social.followerCount", { count: p.follower_count })].filter(Boolean).join(" · ")}
              </AppText>
            </View>
          </PressableScale>
          <PersonFollowButton userId={p.id} />
        </Card>
      ))}
    </Screen>
  );
}
