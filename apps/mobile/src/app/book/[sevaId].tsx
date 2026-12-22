import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { Field } from "@/components/Field";
import { formatMoney, useDateFormat } from "@/components/format";
import { formatTime } from "@/components/formatTime";
import { MockBadge } from "@/components/MockBadge";
import { PressableScale } from "@/components/PressableScale";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useLocalized } from "@/components/useLocalized";
import { getSlots, muhurats, pandits, sevas } from "@/mocks/sevas";
import { temples } from "@/mocks/temples";
import { useBooking } from "@/state/booking";
import { useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;
const dayKey = (iso: string) => new Date(iso).toDateString();

export default function SevaDetails() {
  const { sevaId } = useLocalSearchParams<{ sevaId: string }>();
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const fmt = useDateFormat();
  const { colors, accent } = useTheme();
  const { draft, ensureDraft, updateDraft, reserve } = useBooking();

  const seva = sevas.find((s) => s.id === sevaId);
  useEffect(() => { if (seva) ensureDraft(seva.id); }, [seva, ensureDraft]);

  const isGrah = seva?.kind === "grah_pravesh";
  const temple = temples.find((x) => x.id === seva?.temple_id);
  const pandit = pandits.find((p) => p.temple_id === seva?.temple_id);

  // Re-read slots whenever the draft changes so capacity reflects holds made in this session.
  const slots = useMemo(() => (seva && !isGrah ? getSlots(seva.id) : []), [seva, isGrah, draft?.reservedAt]);
  const days = useMemo(() => [...new Set(slots.map((s) => dayKey(s.starts_at)))], [slots]);
  const selectedSlot = slots.find((s) => s.id === draft?.slotId);
  const [day, setDay] = useState<string | null>(null);
  const activeDay = day ?? (selectedSlot ? dayKey(selectedSlot.starts_at) : days[0]);

  const [errors, setErrors] = useState<{ name?: string; when?: string; address?: string; slot?: string }>({});

  if (!seva || !temple) {
    return (
      <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
        <ScreenHeader title={t("book.title")} />
        <AppText tone="secondary" style={{ padding: S.md }}>{t("book.notFound")}</AppText>
      </SafeAreaView>
    );
  }
  const d = draft && draft.sevaId === seva.id ? draft : null;

  const proceed = () => {
    if (!d) return;
    const next: typeof errors = {};
    if (!d.devoteeName.trim()) next.name = t("book.errName");
    if (isGrah ? !d.muhuratId : !d.slotId) next.when = t(isGrah ? "book.errMuhurat" : "book.errSlot");
    if (isGrah && !d.address.trim()) next.address = t("book.errAddress");
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    if (!reserve()) {
      // 409 Slot Full: nothing was debited, ask for another time.
      updateDraft({ slotId: null });
      setErrors({ slot: t("book.errSlotFull") });
      return;
    }
    router.push("/book/checkout");
  };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScreenHeader title={loc(seva.name)} right={<MockBadge />} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: S.md, paddingTop: S.sm, gap: S.md, paddingBottom: S.xl }}
        >
          <Card style={{ gap: S.xs }}>
            <AppText variant="caption" tone="muted">{loc(temple.name)}</AppText>
            <AppText tone="secondary">{loc(seva.description)}</AppText>
            <AppText variant="price" tone="accent" style={{ marginTop: S.xs }}>{formatMoney(seva.price_paise)}</AppText>
          </Card>

          {isGrah ? (
            <>
              <AppText variant="title_md">{t("book.chooseMuhurat")}</AppText>
              <View style={{ gap: S.sm }}>
                {muhurats.map((m) => {
                  const on = d?.muhuratId === m.id;
                  return (
                    <PressableScale
                      key={m.id}
                      onPress={() => { updateDraft({ muhuratId: m.id }); setErrors((e) => ({ ...e, when: undefined })); }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                    >
                      <Card tinted={on} style={{ flexDirection: "row", alignItems: "center", gap: S.md, paddingVertical: S.sm + 4 }}>
                        <View style={{
                          width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: "center", justifyContent: "center",
                          borderColor: on ? accent.accent_primary : colors.border_default,
                        }}>
                          {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: accent.accent_primary }} />}
                        </View>
                        <View style={{ flex: 1 }}>
                          <AppText variant="title_md">{fmt.full(new Date(m.starts_at))}</AppText>
                          <AppText variant="caption" tone="secondary">{formatTime(m.starts_at)} – {formatTime(m.ends_at)}</AppText>
                        </View>
                      </Card>
                    </PressableScale>
                  );
                })}
              </View>
              {!!errors.when && <AppText variant="caption" style={{ color: colors.status_error }}>{errors.when}</AppText>}

              {pandit && (
                <Card style={{ gap: S.xs }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <AppText variant="caption" tone="muted">{t("book.yourPandit")}</AppText>
                    <AppText variant="caption" tone="muted">{t("book.sampleProfile")}</AppText>
                  </View>
                  <AppText variant="title_md">{loc(pandit.name)}</AppText>
                  <AppText tone="secondary">{loc(pandit.speciality)}</AppText>
                  <AppText variant="caption" tone="secondary">{t("book.yearsExperience", { n: pandit.years_experience })}</AppText>
                </Card>
              )}
            </>
          ) : (
            <>
              <AppText variant="title_md">{t("book.chooseDate")}</AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm }}>
                {days.map((k) => {
                  const date = new Date(k);
                  return (
                    <Chip
                      key={k}
                      label={`${fmt.short[date.getDay()]} ${date.getDate()}`}
                      selected={k === activeDay}
                      onPress={() => setDay(k)}
                    />
                  );
                })}
              </ScrollView>

              <AppText variant="title_md">{t("book.chooseSlot")}</AppText>
              <View style={{ flexDirection: "row", gap: S.sm }}>
                {slots.filter((s) => dayKey(s.starts_at) === activeDay).map((s) => {
                  const on = d?.slotId === s.id;
                  const full = s.remaining === 0;
                  return (
                    <PressableScale
                      key={s.id}
                      disabled={full}
                      onPress={() => { updateDraft({ slotId: s.id }); setErrors((e) => ({ ...e, when: undefined, slot: undefined })); }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on, disabled: full }}
                      style={{
                        flex: 1, minHeight: 60, borderRadius: tokens.radius.button, borderWidth: 1,
                        alignItems: "center", justifyContent: "center", gap: 2, opacity: full ? 0.5 : 1,
                        backgroundColor: on ? accent.accent_primary : full ? colors.bg_subtle : colors.bg_surface,
                        borderColor: on ? accent.accent_primary : colors.border_default,
                      }}
                    >
                      <AppText variant="title_md" tone={on ? "onAccent" : "primary"}>{formatTime(s.starts_at)}</AppText>
                      <AppText variant="caption" tone={on ? "onAccent" : "muted"}>
                        {full ? t("book.slotFull") : t("book.slotsLeft", { n: s.remaining })}
                      </AppText>
                    </PressableScale>
                  );
                })}
              </View>
              {!!(errors.when || errors.slot) && (
                <AppText variant="caption" style={{ color: colors.status_error }}>{errors.slot ?? errors.when}</AppText>
              )}
            </>
          )}

          <Field
            label={t("book.devoteeName")}
            placeholder={t("book.devoteeNamePlaceholder")}
            value={d?.devoteeName ?? ""}
            onChangeText={(devoteeName) => { updateDraft({ devoteeName }); setErrors((e) => ({ ...e, name: undefined })); }}
            error={errors.name}
            autoCapitalize="words"
          />
          <Field label={t("book.gotra")} value={d?.gotra ?? ""} onChangeText={(gotra) => updateDraft({ gotra })} />
          {isGrah && (
            <Field
              label={t("book.address")}
              placeholder={t("book.addressPlaceholder")}
              value={d?.address ?? ""}
              onChangeText={(address) => { updateDraft({ address }); setErrors((e) => ({ ...e, address: undefined })); }}
              error={errors.address}
              multiline
              style={{ minHeight: 84, textAlignVertical: "top" }}
            />
          )}

          <Button label={t("book.proceedToPay")} onPress={proceed} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
