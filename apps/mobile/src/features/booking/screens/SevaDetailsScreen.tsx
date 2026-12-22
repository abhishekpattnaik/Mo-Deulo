import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { templeById, useLocalized, useTemples } from "@/core/catalog";
import { formatMoney, formatTime, useDateFormat } from "@/core/format";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Button, Card, Chip, Field, Gradient, MockBadge, PressableScale, Screen, ScreenHeader, SectionTitle } from "@/core/ui";
import { sankalpPeople } from "@/core/contracts";
import { ApiError, useStore } from "@/core/data";
import { panditForTemple, sevaById, useBookingCatalog, useSlots } from "../data/sevas";
import { useBookingDraft } from "../state/BookingProvider";

const S = tokens.spacing;
const R = tokens.radius.button;
const SLOT_HEIGHT = 60;
const RADIO = 20;
const ADDRESS_HEIGHT = 84;
const FULL_OPACITY = 0.5;
const dayKey = (iso: string) => new Date(iso).toDateString();

type Errors = { name?: string; when?: string; address?: string; slot?: string };

export function SevaDetailsScreen() {
  const { sevaId } = useLocalSearchParams<{ sevaId: string }>();
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const fmt = useDateFormat();
  const { colors, accent } = useTheme();
  const { draft, ensureDraft, updateDraft, reserve } = useBookingDraft();

  const seva = sevaById(sevaId);
  useEffect(() => { if (seva) ensureDraft(seva.id); }, [seva, ensureDraft]);

  const isGrah = seva?.kind === "grah_pravesh";
  const temple = templeById(seva?.temple_id);
  const pandit = panditForTemple(seva?.temple_id);

  useTemples();
  const { muhurats } = useBookingCatalog();
  // Re-read slots when a hold is taken or released, so capacity is current.
  const reservedAt = draft?.reservedAt;
  const { slots, loading: slotsLoading, failed: slotsFailed } = useSlots(seva && !isGrah ? seva.id : undefined, reservedAt);
  const days = useMemo(() => [...new Set(slots.map((s) => dayKey(s.starts_at)))], [slots]);
  const selectedSlot = slots.find((s) => s.id === draft?.slotId);
  const [day, setDay] = useState<string | null>(null);
  const activeDay = day ?? (selectedSlot ? dayKey(selectedSlot.starts_at) : days[0]);
  const daySlots = useMemo(() => slots.filter((s) => dayKey(s.starts_at) === activeDay), [slots, activeDay]);

  const [errors, setErrors] = useState<Errors>({});
  const [reserving, setReserving] = useState(false);
  // Family members from the profile feature, received through a contract. Empty when that feature is off.
  const people = useStore(sankalpPeople);

  if (!seva || !temple) {
    return (
      <Screen header={<ScreenHeader title={t("booking.book.title")} />}>
        <AppText tone="secondary">{t("booking.book.notFound")}</AppText>
      </Screen>
    );
  }
  const d = draft && draft.sevaId === seva.id ? draft : null;

  const proceed = async () => {
    if (!d || reserving) return;
    const next: Errors = {};
    if (!d.devoteeName.trim()) next.name = t("booking.book.errName");
    if (isGrah ? !d.muhuratId : !d.slotId) next.when = t(isGrah ? "booking.book.errMuhurat" : "booking.book.errSlot");
    if (isGrah && !d.address.trim()) next.address = t("booking.book.errAddress");
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setReserving(true);
    try {
      await reserve();
      router.push(ROUTES.checkout);
    } catch (error) {
      if (error instanceof ApiError && error.code === "SLOT_FULL") {
        // Nothing was debited: ask for another time.
        updateDraft({ slotId: null, slotAt: null });
        setErrors({ slot: t("booking.book.errSlotFull") });
      } else {
        setErrors({ slot: t("booking.book.errNetwork") });
      }
    } finally {
      setReserving(false);
    }
  };

  return (
    <Screen scroll={false} bleed header={<ScreenHeader title={loc(seva.name)} right={<MockBadge />} />}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: S.md, paddingTop: S.sm, gap: S.md, paddingBottom: S.xl }}
        >
          <Card variant="tinted" style={{ gap: S.xs }}>
            <AppText variant="caption" tone="muted">{loc(temple.name)}</AppText>
            <AppText tone="secondary">{loc(seva.description)}</AppText>
            <AppText variant="title_lg" tone="accent" style={{ marginTop: S.xs }}>{formatMoney(seva.price_paise)}</AppText>
          </Card>

          {isGrah ? (
            <>
              <SectionTitle title={t("booking.book.chooseMuhurat")} />
              <View style={{ gap: S.sm }}>
                {muhurats.map((m) => {
                  const on = d?.muhuratId === m.id;
                  return (
                    <PressableScale
                      key={m.id}
                      onPress={() => { updateDraft({ muhuratId: m.id, slotAt: m.starts_at }); setErrors((e) => ({ ...e, when: undefined, slot: undefined })); }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                    >
                      <Card variant={on ? "tinted" : "plain"} style={{ flexDirection: "row", alignItems: "center", gap: S.md, paddingVertical: S.sm + S.xs }}>
                        <View style={{
                          width: RADIO, height: RADIO, borderRadius: RADIO / 2, borderWidth: 2, alignItems: "center", justifyContent: "center",
                          borderColor: on ? accent.accent_primary : colors.border_default,
                        }}>
                          {on && <View style={{ width: RADIO / 2, height: RADIO / 2, borderRadius: RADIO / 4, backgroundColor: accent.accent_primary }} />}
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
              {!!(errors.when || errors.slot) && <AppText variant="caption" tone="error">{errors.slot ?? errors.when}</AppText>}

              {pandit && (
                <Card variant="warm" style={{ gap: S.xs }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <AppText variant="caption" tone="muted">{t("booking.book.yourPandit")}</AppText>
                    <AppText variant="caption" tone="muted">{t("booking.book.sampleProfile")}</AppText>
                  </View>
                  <AppText variant="title_md">{loc(pandit.name)}</AppText>
                  <AppText tone="secondary">{loc(pandit.speciality)}</AppText>
                  <AppText variant="caption" tone="secondary">{t("booking.book.yearsExperience", { n: pandit.years_experience })}</AppText>
                </Card>
              )}
            </>
          ) : (
            <>
              <SectionTitle title={t("booking.book.chooseDate")} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm }}>
                {days.map((k) => {
                  const date = new Date(k);
                  return (
                    <Chip key={k} label={`${fmt.short[date.getDay()]} ${date.getDate()}`} selected={k === activeDay} onPress={() => setDay(k)} />
                  );
                })}
              </ScrollView>

              <SectionTitle title={t("booking.book.chooseSlot")} />
              {slotsLoading && slots.length === 0 && <AppText tone="secondary">{t("booking.book.loadingSlots")}</AppText>}
              {slotsFailed && <AppText variant="caption" tone="error">{t("booking.book.errNetwork")}</AppText>}
              {!slotsLoading && !slotsFailed && slots.length === 0 && <AppText tone="secondary">{t("booking.book.noSlots")}</AppText>}
              <View style={{ flexDirection: "row", gap: S.sm }}>
                {daySlots.map((s) => {
                  const on = d?.slotId === s.id;
                  const full = s.remaining === 0;
                  return (
                    <PressableScale
                      key={s.id}
                      disabled={full}
                      onPress={() => { updateDraft({ slotId: s.id, slotAt: s.starts_at }); setErrors((e) => ({ ...e, when: undefined, slot: undefined })); }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on, disabled: full }}
                      style={[
                        {
                          flex: 1, minHeight: SLOT_HEIGHT, borderRadius: R, borderWidth: 1,
                          alignItems: "center", justifyContent: "center", gap: S.xxs, opacity: full ? FULL_OPACITY : 1,
                          backgroundColor: on ? accent.accent_primary : full ? colors.bg_subtle : colors.bg_surface,
                          borderColor: on ? accent.accent_primary : colors.border_default,
                        },
                        on && shadow("card"),
                      ]}
                    >
                      {on && <Gradient fill name="sheen" direction="vertical" style={{ borderRadius: R }} />}
                      <AppText variant="title_md" tone={on ? "onAccent" : "primary"}>{formatTime(s.starts_at)}</AppText>
                      <AppText variant="caption" tone={on ? "onAccent" : "muted"}>
                        {full ? t("booking.book.slotFull") : t("booking.book.slotsLeft", { n: s.remaining })}
                      </AppText>
                    </PressableScale>
                  );
                })}
              </View>
              {!!(errors.when || errors.slot) && (
                <AppText variant="caption" tone="error">{errors.slot ?? errors.when}</AppText>
              )}
            </>
          )}

          {people.length > 0 && (
            <View style={{ gap: S.xs }}>
              <AppText variant="caption" tone="secondary">{t("booking.book.fillFrom")}</AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm }}>
                {people.map((person) => (
                  <Chip
                    key={person.id}
                    label={person.name}
                    selected={d?.devoteeName === person.name}
                    onPress={() => { updateDraft({ devoteeName: person.name, gotra: person.gotra ?? "" }); setErrors((e) => ({ ...e, name: undefined })); }}
                  />
                ))}
              </ScrollView>
            </View>
          )}

          <Field
            label={t("booking.book.devoteeName")}
            placeholder={t("booking.book.devoteeNamePlaceholder")}
            value={d?.devoteeName ?? ""}
            onChangeText={(devoteeName) => { updateDraft({ devoteeName }); setErrors((e) => ({ ...e, name: undefined })); }}
            error={errors.name}
            autoCapitalize="words"
          />
          <Field label={t("booking.book.gotra")} value={d?.gotra ?? ""} onChangeText={(gotra) => updateDraft({ gotra })} />
          {isGrah && (
            <Field
              label={t("booking.book.address")}
              placeholder={t("booking.book.addressPlaceholder")}
              value={d?.address ?? ""}
              onChangeText={(address) => { updateDraft({ address }); setErrors((e) => ({ ...e, address: undefined })); }}
              error={errors.address}
              multiline
              style={{ minHeight: ADDRESS_HEIGHT, textAlignVertical: "top" }}
            />
          )}

          <Button label={t("booking.book.proceedToPay")} onPress={proceed} loading={reserving} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
