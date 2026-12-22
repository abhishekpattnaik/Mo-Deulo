import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { formatMoney, useDateFormat } from "@/components/format";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MockBadge } from "@/components/MockBadge";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SummaryRow } from "@/components/SummaryRow";
import { useLocalized } from "@/components/useLocalized";
import { sevas } from "@/mocks/sevas";
import { temples } from "@/mocks/temples";
import { draftSlotAt, HOLD_MS, useBooking } from "@/state/booking";
import { ThemeScope, useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;
const MOCK_PAYMENT_MS = 1500;

function Banner({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={{ backgroundColor: "#FEF2F2", borderColor: "#FCA5A5", borderWidth: 1, borderRadius: tokens.radius.button, padding: S.md - 4 }}
    >
      <AppText style={{ color: colors.status_error }}>{text}</AppText>
    </View>
  );
}

function Checkout() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const fmt = useDateFormat();
  const { colors } = useTheme();
  const { draft, reserve, releaseHold, confirmPaid } = useBooking();

  const [outcome, setOutcome] = useState<"success" | "failure">("success");
  const [processing, setProcessing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(id); if (timer.current) clearTimeout(timer.current); };
  }, []);

  const seva = sevas.find((s) => s.id === draft?.sevaId);
  const temple = temples.find((x) => x.id === seva?.temple_id);
  const slotAt = draft ? draftSlotAt(draft) : null;

  const msLeft = draft?.reservedAt ? draft.reservedAt + HOLD_MS - now : 0;
  const expired = !!draft?.reservedAt && msLeft <= 0;
  useEffect(() => { if (expired && !processing) releaseHold(); }, [expired, processing, releaseHold]);

  if (!draft || !seva || !temple || !slotAt) {
    return (
      <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
        <ScreenHeader title={t("checkout.title")} />
        <AppText tone="secondary" style={{ padding: S.md }}>{t("checkout.nothingToPay")}</AppText>
      </SafeAreaView>
    );
  }

  const held = !!draft.reservedAt && !expired;
  const mm = String(Math.max(0, Math.floor(msLeft / 60000))).padStart(2, "0");
  const ss = String(Math.max(0, Math.floor((msLeft % 60000) / 1000))).padStart(2, "0");

  const pay = () => {
    setFailed(false);
    // After a failed attempt the slot lock was released, so reserve again first.
    if (!held && !reserve()) { router.back(); return; }
    setProcessing(true);
    timer.current = setTimeout(() => {
      setProcessing(false);
      if (outcome === "failure") { releaseHold(); setFailed(true); return; }
      const booking = confirmPaid();
      if (booking) router.replace({ pathname: "/book/confirmation", params: { bookingId: booking.id } });
    }, MOCK_PAYMENT_MS);
  };

  const lostHold = !held && !failed && !processing;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScreenHeader title={t("checkout.title")} right={<MockBadge />} />
      <ScrollView contentContainerStyle={{ padding: S.md, paddingTop: S.sm, gap: S.md, paddingBottom: S.xl }}>
        {/* Language can change mid-checkout: the draft lives in BookingProvider, so nothing is lost. */}
        <LanguageSwitcher />

        {failed && <Banner text={t("checkout.payFailed")} />}
        {lostHold && <Banner text={t("checkout.holdExpired")} />}

        <Card style={{ gap: S.sm }}>
          <AppText variant="title_md">{t("checkout.summary")}</AppText>
          <SummaryRow label={t("checkout.seva")} value={loc(seva.name)} />
          <SummaryRow label={t("checkout.temple")} value={loc(temple.name)} />
          <SummaryRow label={t("checkout.dateTime")} value={fmt.dateTime(slotAt)} />
          <SummaryRow label={t("checkout.devotee")} value={draft.devoteeName.trim()} />
          {!!draft.gotra.trim() && <SummaryRow label={t("checkout.gotra")} value={draft.gotra.trim()} />}
          {seva.kind === "grah_pravesh" && <SummaryRow label={t("receipt.address")} value={draft.address.trim()} />}
          <View style={{ borderTopWidth: 1, borderTopColor: colors.border_default, paddingTop: S.sm }}>
            <SummaryRow label={t("checkout.total")} value={formatMoney(seva.price_paise)} strong />
          </View>
        </Card>

        {held && (
          <AppText variant="caption" tone="secondary" style={{ textAlign: "center", fontVariant: ["tabular-nums"] }}>
            {t("checkout.holdTimer", { time: `${mm}:${ss}` })}
          </AppText>
        )}

        <Card style={{ gap: S.sm, backgroundColor: colors.bg_subtle }}>
          <AppText variant="caption" tone="secondary">{t("checkout.mockOutcome")}</AppText>
          <View style={{ flexDirection: "row", gap: S.sm }}>
            <Chip label={t("checkout.outcomeSuccess")} selected={outcome === "success"} onPress={() => setOutcome("success")} />
            <Chip label={t("checkout.outcomeFailure")} selected={outcome === "failure"} onPress={() => setOutcome("failure")} />
          </View>
        </Card>

        {lostHold ? (
          <Button label={t("checkout.chooseAgain")} onPress={() => router.back()} />
        ) : (
          <Button
            label={processing ? t("checkout.processing") : t("checkout.payUpi", { amount: formatMoney(seva.price_paise) })}
            onPress={pay}
            loading={processing}
          />
        )}
        <AppText variant="caption" tone="muted" style={{ textAlign: "center" }}>{t("checkout.mockNote")}</AppText>
      </ScrollView>
    </SafeAreaView>
  );
}

/** UPI checkout always renders in neutral colours, whatever the day's lucky colour. */
export default function CheckoutScreen() {
  return (
    <ThemeScope freezeTheme>
      <Checkout />
    </ThemeScope>
  );
}
