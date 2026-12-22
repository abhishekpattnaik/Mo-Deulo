import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { API, SOCIAL } from "@/config";
import { useCities, useLocalized } from "@/core/catalog";
import { ApiError } from "@/core/data";
import { Avatar, deleteMyPublicProfile, pickImage, saveMyPublicProfile, setMyAvatar, useMyPublicProfile } from "@/core/social";
import { AppText, Button, Card, Chip, Field, Notice, PressableScale, Screen, ScreenHeader } from "@/core/ui";

const S = tokens.spacing;
const wrap = { flexDirection: "row", flexWrap: "wrap", gap: S.sm } as const;
interface Form { name: string; username: string; bio: string; cityId: string | null }

/** "Asha Mohanty" -> "asha.mohanty": a first suggestion the devotee can change. */
const suggest = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ".").replace(/[^a-z0-9_.]/g, "").slice(0, SOCIAL.usernameMaxLength);
const clean = (username: string) => username.toLowerCase().replace(/^@/, "").replace(/[^a-z0-9_.]/g, "").slice(0, SOCIAL.usernameMaxLength);

/**
 * Making or editing the devotee's public profile: what other devotees see of
 * them. It is separate from Profile and family, whose details are never
 * shown to anyone. The form stays above the keyboard.
 */
export function MyPublicProfileScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const cities = useCities();
  const profile = useMyPublicProfile();
  const [form, setForm] = useState<Form>({ name: profile?.display_name ?? "", username: profile?.username ?? "", bio: profile?.bio ?? "", cityId: profile?.city_id ?? null });
  // Until the devotee types a username of their own, it follows the name.
  const [ownUsername, setOwnUsername] = useState(!!profile);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!API.enabled) return <Screen header={<ScreenHeader title={t("social.myProfileTitle")} />}><Notice tone="info" text={t("social.needsServer")} /></Screen>;

  const username = ownUsername ? form.username : suggest(form.name);
  const usernameOk = SOCIAL.usernamePattern.test(username);
  const run = async (action: () => Promise<void>, leave = false) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      if (leave && router.canGoBack()) router.back();
    } catch (failure) {
      setError(t(failure instanceof ApiError && failure.code === "USERNAME_TAKEN" ? "social.usernameTaken" : "social.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen header={<ScreenHeader title={t(profile ? "social.editTitle" : "social.createTitle")} />} scrollProps={{ keyboardShouldPersistTaps: "handled" }}>
        <Notice tone="info" text={t("social.publicNote")} />
        {error ? <Notice tone="error" text={error} /> : null}

        {profile ? (
          <Card style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
            <Avatar name={profile.display_name} url={profile.avatar_url} size={SOCIAL.avatarLargeSize} />
            <View style={{ flex: 1, gap: S.sm }}>
              <PressableScale onPress={() => void pickImage(true).then((image) => { if (image) void run(() => setMyAvatar(image)); })} accessibilityRole="button">
                <AppText variant="label" tone="accent">{t(profile.avatar_url ? "social.changePhoto" : "social.addPhoto")}</AppText>
              </PressableScale>
              {profile.avatar_url ? (
                <PressableScale onPress={() => void run(() => setMyAvatar(null))} accessibilityRole="button">
                  <AppText variant="label" tone="secondary">{t("social.removePhoto")}</AppText>
                </PressableScale>
              ) : null}
            </View>
          </Card>
        ) : null}

        <Card variant="warm" style={{ gap: S.sm }}>
          <Field label={t("social.displayName")} value={form.name} maxLength={SOCIAL.displayNameMaxLength} autoCapitalize="words" onChangeText={(name) => setForm({ ...form, name })} />
          <Field
            label={t("social.username")} value={username} maxLength={SOCIAL.usernameMaxLength} autoCapitalize="none" autoCorrect={false}
            onChangeText={(value) => { setOwnUsername(true); setForm({ ...form, username: clean(value) }); }}
            error={username.length > 0 && !usernameOk ? t("social.usernameRule") : undefined}
          />
          <AppText variant="caption" tone="muted">{t("social.usernameHint", { username: username || "…" })}</AppText>
          <Field label={t("social.bio")} value={form.bio} maxLength={SOCIAL.bioMaxLength} multiline onChangeText={(bio) => setForm({ ...form, bio })} />
          <AppText variant="caption" tone="muted" style={{ textAlign: "right" }}>{form.bio.length}/{SOCIAL.bioMaxLength}</AppText>
          <AppText variant="caption" tone="secondary">{t("social.city")}</AppText>
          <View style={wrap}>
            {cities.map((c) => <Chip key={c.id} label={loc(c.name)} selected={form.cityId === c.id} onPress={() => setForm({ ...form, cityId: form.cityId === c.id ? null : c.id })} />)}
          </View>
          <Button
            label={t("social.save")} disabled={form.name.trim().length === 0 || !usernameOk} loading={busy}
            onPress={() => void run(() => saveMyPublicProfile({
              display_name: form.name.trim(), username,
              ...(form.bio.trim() ? { bio: form.bio.trim() } : {}),
              ...(form.cityId ? { city_id: form.cityId } : {}),
            }), true)}
          />
        </Card>

        {profile ? (
          <Button
            label={t("social.remove")} variant="secondary"
            onPress={() => Alert.alert(t("social.removeTitle"), t("social.removeBody"), [
              { text: t("social.cancel"), style: "cancel" },
              { text: t("social.remove"), style: "destructive", onPress: () => void run(deleteMyPublicProfile, true) },
            ])}
          />
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}
