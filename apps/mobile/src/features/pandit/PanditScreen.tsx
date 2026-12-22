import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { Locale } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { API, LOCALES, PANDIT } from "@/config";
import { useLocalized, useTemples } from "@/core/catalog";
import { AppText, Button, Card, Chip, Field, Notice, Screen, ScreenHeader, SectionTitle, StatusPill, type StatusTone } from "@/core/ui";
import { askTemple, fetchMyPandit, saveMyPandit, withdraw, type MyPandit, type PanditForm } from "./data";

const S = tokens.spacing;
const wrap = { flexDirection: "row", flexWrap: "wrap", gap: S.sm } as const;
const EMPTY: PanditForm = { name: "", speciality: "", years: "", languages: [], bio: "" };
const TONE: Record<string, StatusTone> = { pending: "warning", approved: "success", rejected: "neutral" };

/**
 * For pandits: make a profile, then ask temples to list them. Each temple's
 * trust approves or rejects in the portal; an approved pandit is shown to
 * that temple's followers and can be given its bookings.
 */
export function PanditScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const temples = useTemples();
  const [mine, setMine] = useState<MyPandit | null>(null);
  const [form, setForm] = useState<PanditForm | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!API.enabled) return;
    let cancelled = false;
    fetchMyPandit().then((m) => { if (!cancelled) setMine(m); }).catch(() => { if (!cancelled) setError(t("pandit.loadFailed")); });
    return () => { cancelled = true; };
  }, [t]);

  /** Runs a change and shows the result, or a message if it failed. */
  const run = async (change: () => Promise<MyPandit>) => {
    setBusy(true);
    setError(null);
    try {
      setMine(await change());
      setForm(null);
    } catch {
      setError(t("pandit.failed"));
    } finally {
      setBusy(false);
    }
  };

  if (!API.enabled) return <Screen header={<ScreenHeader title={t("pandit.title")} />}><Notice tone="info" text={t("pandit.needsServer")} /></Screen>;

  const profile = mine?.profile ?? null;
  // The form is shown to make a first profile, or when the pandit chooses to edit.
  const editing = form ?? (mine && !profile ? EMPTY : null);
  const set = (patch: Partial<PanditForm>) => setForm({ ...(editing ?? EMPTY), ...patch });
  const years = Number(editing?.years);
  const valid = !!editing && editing.name.trim() !== "" && editing.speciality.trim() !== "" && editing.years.trim() !== ""
    && Number.isInteger(years) && years >= 0 && years <= PANDIT.maxYears && editing.languages.length > 0;

  return (
    <Screen header={<ScreenHeader title={t("pandit.title")} />}>
      <Notice tone="info" text={t("pandit.intro")} />
      {error ? <Notice tone="error" text={error} /> : null}
      {!mine && !error ? <AppText tone="secondary">{t("pandit.loading")}</AppText> : null}

      {profile && !editing ? (
        <Card style={{ gap: S.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
            <AppText variant="title_md" style={{ flex: 1 }}>{loc(profile.name)}</AppText>
            {profile.kyc_status === "verified" ? <StatusPill label={t("pandit.verified")} tone="success" /> : null}
          </View>
          <AppText tone="secondary">{loc(profile.speciality)} · {t("pandit.yearsShort", { count: profile.years_experience })}</AppText>
          {profile.bio ? <AppText tone="secondary">{loc(profile.bio)}</AppText> : null}
          <Button
            label={t("pandit.edit")} variant="secondary"
            onPress={() => setForm({
              name: profile.name.en, speciality: profile.speciality.en, years: String(profile.years_experience),
              languages: profile.languages.filter((l): l is Locale => LOCALES.some((x) => x.code === l)), bio: profile.bio?.en ?? "",
            })}
          />
        </Card>
      ) : null}

      {editing ? (
        <Card variant="warm" style={{ gap: S.sm }}>
          <SectionTitle title={t(profile ? "pandit.editTitle" : "pandit.createTitle")} />
          <Field label={t("pandit.name")} value={editing.name} maxLength={PANDIT.nameMaxLength} autoCapitalize="words" onChangeText={(name) => set({ name })} />
          <Field label={t("pandit.speciality")} value={editing.speciality} maxLength={PANDIT.nameMaxLength} onChangeText={(speciality) => set({ speciality })} />
          <Field label={t("pandit.years")} value={editing.years} keyboardType="number-pad" maxLength={2} onChangeText={(v) => set({ years: v.replace(/[^0-9]/g, "") })} />
          <AppText variant="caption" tone="secondary">{t("pandit.languages")}</AppText>
          <View style={wrap}>
            {LOCALES.map((l) => (
              <Chip
                key={l.code} label={l.native} selected={editing.languages.includes(l.code)}
                onPress={() => set({ languages: editing.languages.includes(l.code) ? editing.languages.filter((x) => x !== l.code) : [...editing.languages, l.code] })}
              />
            ))}
          </View>
          <Field label={t("pandit.bio")} value={editing.bio} maxLength={PANDIT.bioMaxLength} multiline onChangeText={(bio) => set({ bio })} />
          <Button label={t("pandit.save")} disabled={!valid} loading={busy} onPress={() => void run(() => saveMyPandit(editing))} />
          {profile ? <Button label={t("pandit.cancel")} variant="secondary" onPress={() => setForm(null)} /> : null}
        </Card>
      ) : null}

      {profile ? (
        <Card style={{ gap: S.md }}>
          <SectionTitle title={t("pandit.temples")} />
          <AppText variant="caption" tone="secondary">{t("pandit.templesHint")}</AppText>
          {temples.map((temple) => {
            const request = mine?.requests.find((r) => r.temple_id === temple.id);
            return (
              <View key={temple.id} style={{ gap: S.xs }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
                  <AppText style={{ flex: 1 }}>{loc(temple.name)}</AppText>
                  {request ? <StatusPill label={t(`pandit.status.${request.status}`)} tone={TONE[request.status] ?? "neutral"} /> : null}
                </View>
                {!request || request.status === "rejected" ? (
                  <Button label={t(request ? "pandit.askAgain" : "pandit.ask")} variant="secondary" disabled={busy} onPress={() => void run(() => askTemple(temple.id))} />
                ) : (
                  <Button label={t(request.status === "approved" ? "pandit.leave" : "pandit.withdraw")} variant="secondary" disabled={busy} onPress={() => void run(() => withdraw(request.id))} />
                )}
              </View>
            );
          })}
        </Card>
      ) : null}
    </Screen>
  );
}
