import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { API, ROUTES, SOCIAL } from "@/config";
import { useCities, useLocalized } from "@/core/catalog";
import { deleteMyPublicProfile, DevoteePostCard, pickImage, saveMyPublicProfile, setMyAvatar, useMyPublicProfile, usePostsVersion } from "@/core/social";
import { AppText, Button, Card, Chip, Field, Notice, Screen, ScreenHeader, SectionTitle } from "@/core/ui";
import { ProfileHeader } from "./components/ProfileHeader";
import { fetchPerson, type PersonPage } from "./data";

const S = tokens.spacing;
const wrap = { flexDirection: "row", flexWrap: "wrap", gap: S.sm } as const;
interface Form { name: string; bio: string; cityId: string | null }

/**
 * The devotee's own public profile: what other devotees see of them. It is
 * separate from Profile and family, whose details are never shown to anyone.
 */
export function MyPublicProfileScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const cities = useCities();
  const profile = useMyPublicProfile();
  const version = usePostsVersion();
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState<PersonPage | null>(null);
  const myId = profile?.id;

  // The devotee's own posts, fetched again whenever one is written or deleted.
  useEffect(() => {
    if (!API.enabled || !myId) return;
    let cancelled = false;
    fetchPerson(myId).then((page) => { if (!cancelled) setMine(page); }).catch(() => {});
    return () => { cancelled = true; };
  }, [myId, version]);

  if (!API.enabled) return <Screen header={<ScreenHeader title={t("social.myProfileTitle")} />}><Notice tone="info" text={t("social.needsServer")} /></Screen>;

  // The form shows to make a first profile, or when the devotee chooses to edit.
  const editing = form ?? (profile ? null : { name: "", bio: "", cityId: null });
  const set = (patch: Partial<Form>) => setForm({ ...(editing ?? { name: "", bio: "", cityId: null }), ...patch });
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      setForm(null);
    } catch {
      setError(t("social.failed"));
    } finally {
      setBusy(false);
    }
  };
  const posts = mine && mine.profile.id === myId ? mine.posts : [];

  return (
    <Screen header={<ScreenHeader title={t("social.myProfileTitle")} />} scrollProps={{ keyboardShouldPersistTaps: "handled" }}>
      <Notice tone="info" text={t("social.publicNote")} />
      {error ? <Notice tone="error" text={error} /> : null}

      {profile && !editing ? (
        <Card style={{ gap: S.md }}>
          <ProfileHeader profile={profile} />
          <Button label={t("social.edit")} variant="secondary" onPress={() => setForm({ name: profile.display_name, bio: profile.bio ?? "", cityId: profile.city_id ?? null })} />
          <Button label={t(profile.avatar_url ? "social.changePhoto" : "social.addPhoto")} variant="secondary" onPress={() => void pickImage(true).then((image) => { if (image) void run(() => setMyAvatar(image)); })} />
          {profile.avatar_url ? <Button label={t("social.removePhoto")} variant="secondary" onPress={() => void run(() => setMyAvatar(null))} /> : null}
        </Card>
      ) : null}

      {editing ? (
        <Card variant="warm" style={{ gap: S.sm }}>
          <SectionTitle title={t(profile ? "social.editTitle" : "social.createTitle")} />
          <Field label={t("social.displayName")} value={editing.name} maxLength={SOCIAL.displayNameMaxLength} autoCapitalize="words" onChangeText={(name) => set({ name })} />
          <Field label={t("social.bio")} value={editing.bio} maxLength={SOCIAL.bioMaxLength} multiline onChangeText={(bio) => set({ bio })} />
          <AppText variant="caption" tone="secondary">{t("social.city")}</AppText>
          <View style={wrap}>
            {cities.map((c) => <Chip key={c.id} label={loc(c.name)} selected={editing.cityId === c.id} onPress={() => set({ cityId: editing.cityId === c.id ? null : c.id })} />)}
          </View>
          <Button
            label={t("social.save")} disabled={editing.name.trim().length === 0} loading={busy}
            onPress={() => void run(() => saveMyPublicProfile({
              display_name: editing.name.trim(),
              ...(editing.bio.trim() ? { bio: editing.bio.trim() } : {}),
              ...(editing.cityId ? { city_id: editing.cityId } : {}),
            }))}
          />
          {profile ? <Button label={t("social.cancel")} variant="secondary" onPress={() => setForm(null)} /> : null}
        </Card>
      ) : null}

      <Button label={t("social.findPeople")} variant="secondary" onPress={() => router.navigate(ROUTES.people)} />

      {profile ? (
        <>
          <SectionTitle title={t("social.myPosts")} />
          {posts.length === 0 ? <AppText tone="secondary">{t("social.noPostsMine")}</AppText> : null}
          {posts.map((post) => <DevoteePostCard key={post.id} post={post} />)}
          <Button label={t("social.writePost")} variant="secondary" onPress={() => router.navigate(ROUTES.feed)} />
          <Button
            label={t("social.remove")} variant="secondary"
            onPress={() => Alert.alert(t("social.removeTitle"), t("social.removeBody"), [
              { text: t("social.cancel"), style: "cancel" },
              { text: t("social.remove"), style: "destructive", onPress: () => void run(deleteMyPublicProfile) },
            ])}
          />
        </>
      ) : null}
    </Screen>
  );
}
