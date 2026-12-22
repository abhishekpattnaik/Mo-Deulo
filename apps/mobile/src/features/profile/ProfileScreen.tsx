import React, { useState } from "react";
import { Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { API, BIRTH_PLACES, PROFILE } from "@/config";
import { RASHI_KEYS } from "@/core/catalog";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Button, Card, Chip, Field, IconButton, Notice, Screen, ScreenHeader, SectionTitle } from "@/core/ui";
import { removeMember, saveMember, setServerStorage, updateBirth, useProfile, type FamilyMember } from "./data/profile";

const S = tokens.spacing;
const wrap = { flexDirection: "row", flexWrap: "wrap", gap: S.sm } as const;
const newMember = (): FamilyMember => ({ id: `fm-${Date.now().toString(36)}`, name: "", gotra: "", rashi: null, birthday: "" });

function MemberForm({ initial, onDone }: { initial: FamilyMember; onDone: () => void }) {
  const { t } = useTranslation();
  const [member, setMember] = useState(initial);
  const [error, setError] = useState<string | undefined>();

  const save = () => {
    if (!member.name.trim()) { setError(t("profile.errName")); return; }
    if (!saveMember({ ...member, name: member.name.trim(), gotra: member.gotra.trim(), birthday: member.birthday.trim() })) {
      setError(t("profile.limit", { n: PROFILE.maxFamilyMembers }));
      return;
    }
    onDone();
  };

  return (
    <Card variant="warm" style={{ gap: S.sm }}>
      <Field label={t("profile.name")} value={member.name} maxLength={PROFILE.nameMaxLength} autoCapitalize="words"
        onChangeText={(name) => { setMember((m) => ({ ...m, name })); setError(undefined); }} error={error} />
      <Field label={t("profile.gotra")} value={member.gotra} onChangeText={(gotra) => setMember((m) => ({ ...m, gotra }))} />
      <Field label={t("profile.birthday")} value={member.birthday} onChangeText={(birthday) => setMember((m) => ({ ...m, birthday }))} />
      <AppText variant="caption" tone="secondary">{t("profile.rashi")}</AppText>
      <View style={wrap}>
        {RASHI_KEYS.map((key) => (
          <Chip key={key} label={t(`rashi.${key}`)} selected={member.rashi === key}
            onPress={() => setMember((m) => ({ ...m, rashi: m.rashi === key ? null : key }))} />
        ))}
      </View>
      <Button label={t("profile.save")} onPress={save} />
      <Button label={t("profile.cancel")} variant="secondary" onPress={onDone} />
    </Card>
  );
}

export function ProfileScreen() {
  const { t } = useTranslation();
  const { colors, accent } = useTheme();
  const profile = useProfile();
  const { rashi, setRashi } = usePrefs();
  const [editing, setEditing] = useState<FamilyMember | null>(null);
  const full = profile.family.length >= PROFILE.maxFamilyMembers;

  return (
    <Screen header={<ScreenHeader title={t("profile.title")} />}>
      <Notice tone="info" text={t("profile.privacy")} />

      {API.enabled ? (
        // Storing birth and family details on the server is the devotee's own choice, off until they turn it on.
        <Card style={{ gap: S.sm }}>
          <SectionTitle
            title={t("profile.server.title")}
            right={
              <Switch
                value={profile.server === "on"}
                onValueChange={setServerStorage}
                trackColor={{ true: accent.accent_primary, false: colors.border_default }}
                accessibilityLabel={t("profile.server.title")}
              />
            }
          />
          <AppText variant="caption" tone="secondary">{t(profile.server === "on" ? "profile.server.on" : "profile.server.off")}</AppText>
        </Card>
      ) : null}

      <Card style={{ gap: S.sm }}>
        <SectionTitle title={t("profile.birth")} />
        <Field label={t("profile.dob")} placeholder={t("profile.dobHint")} value={profile.dob} onChangeText={(dob) => updateBirth({ dob })} />
        <Field label={t("profile.time")} placeholder={t("profile.timeHint")} value={profile.birthTime} onChangeText={(birthTime) => updateBirth({ birthTime })} />
        <AppText variant="caption" tone="secondary">{t("profile.place")}</AppText>
        <View style={wrap}>
          {BIRTH_PLACES.map((place) => (
            <Chip key={place.id} label={place.name} script="en" selected={profile.birthPlace === place.id}
              onPress={() => updateBirth({ birthPlace: profile.birthPlace === place.id ? "" : place.id })} />
          ))}
        </View>
        <AppText variant="caption" tone="muted">{t("profile.placeHint")}</AppText>
      </Card>

      <Card style={{ gap: S.sm }}>
        <SectionTitle title={t("profile.rashi")} />
        <View style={wrap}>
          {RASHI_KEYS.map((key) => (
            <Chip key={key} label={t(`rashi.${key}`)} selected={rashi === key} onPress={() => setRashi(rashi === key ? null : key)} />
          ))}
        </View>
        <AppText variant="caption" tone="muted">{t("profile.derivedNote")}</AppText>
      </Card>

      <SectionTitle title={t("profile.family")} />
      <AppText variant="caption" tone="secondary">{t("profile.familyHint", { n: PROFILE.maxFamilyMembers })}</AppText>
      {profile.family.length === 0 && !editing && <AppText tone="secondary">{t("profile.empty")}</AppText>}

      {profile.family.map((m) =>
        editing?.id === m.id ? (
          <MemberForm key={m.id} initial={m} onDone={() => setEditing(null)} />
        ) : (
          <Card key={m.id} style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
            <View style={{ flex: 1, gap: S.xxs }}>
              <AppText variant="title_md">{m.name}</AppText>
              <AppText variant="caption" tone="secondary">
                {[m.gotra, m.rashi ? t(`rashi.${m.rashi}`) : "", m.birthday].filter(Boolean).join(" · ") || "—"}
              </AppText>
            </View>
            <IconButton icon="create-outline" label={t("profile.edit")} onPress={() => setEditing(m)} />
            <IconButton icon="trash-outline" label={t("profile.remove")} onPress={() => removeMember(m.id)} />
          </Card>
        ),
      )}

      {editing && !profile.family.some((m) => m.id === editing.id) && <MemberForm initial={editing} onDone={() => setEditing(null)} />}
      {!editing && (full
        ? <AppText variant="caption" tone="muted">{t("profile.limit", { n: PROFILE.maxFamilyMembers })}</AppText>
        : <Button label={t("profile.add")} variant="secondary" onPress={() => setEditing(newMember())} />)}
    </Screen>
  );
}
