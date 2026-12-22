import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { BOOKING, ROUTES } from "@/config";
import { templeById, useLocalized, useTemples } from "@/core/catalog";
import { formatMoney, useDateFormat } from "@/core/format";
import { ThemeScope } from "@/core/theme/ThemeProvider";
import { AppText, Button, Card, Chip, LanguageSwitcher, MockBadge, Notice, Screen, ScreenHeader, SummaryRow } from "@/core/ui";
import { HoldCountdown } from "../components/HoldCountdown";
import { sevaById } from "../data/sevas";
import { useBookingDraft } from "../state/BookingProvider";

const S = tokens.spacing;

function Checkout() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const fmt = useDateFormat();
  const { draft, choosesOutcome, reserve, releaseHold, confirmPaid } = useBookingDraft();
  useTemples();

  const [outcome, setOutcome] = useState<"success" | "failure">("success");
  const [processing, setProcessing] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  // The countdown reports expiry; a payment already in flight is allowed to finish.
  const processingRef = useRef(false);
  processingRef.current = processing;
  const onExpire = useCallback(() => { if (!processingRef.current) releaseHold(); }, [releaseHold]);

  const seva = sevaById(draft?.sevaId);
  const temple = templeById(seva?.temple_id);
  const slotAt = draft?.slotAt ?? null;

  if (!draft || !seva || !temple || !slotAt) {
    return (
      <Screen header={<ScreenHeader title={t("booking.checkout.title")} />}>
        <AppText tone="secondary">{t("booking.checkout.nothingToPay")}</AppText>
      </Screen>
    );
  }

  const held = draft.reservedAt !== null;

  /** Runs the payment once the slot is held. */
  const settle = async () => {
    if (choosesOutcome && outcome === "failure") { releaseHold(); setFailed(true); return; }
    const booking = await confirmPaid();
    router.replace({ pathname: ROUTES.confirmation, params: { bookingId: booking.id } });
  };

  const pay = async () => {
    setFailed(false);
    setProcessing(true);
    try {
      // After a failed attempt the slot lock was released, so reserve again first.
      if (!held) await reserve();
      if (choosesOutcome) {
        // Sample build: pretend to wait for the payment confirmation.
        timer.current = setTimeout(() => { void settle().catch(() => setFailed(true)).finally(() => setProcessing(false)); }, BOOKING.mockPaymentMs);
        return;
      }
      await settle();
    } catch {
      setFailed(true);
    }
    setProcessing(false);
  };

  const lostHold = !held && !failed && !processing;
  const amount = formatMoney(seva.price_paise);

  return (
    <Screen header={<ScreenHeader title={t("booking.checkout.title")} right={<MockBadge />} />}>
      {/* Language can change mid-checkout: the draft lives in BookingProvider, so nothing is lost. */}
      <LanguageSwitcher />

      {failed && <Notice tone="error" text={t("booking.checkout.payFailed")} />}
      {lostHold && <Notice tone="error" text={t("booking.checkout.holdExpired")} />}

      <Card style={{ gap: S.sm }}>
        <AppText variant="title_md">{t("booking.checkout.summary")}</AppText>
        <SummaryRow label={t("booking.checkout.seva")} value={loc(seva.name)} />
        <SummaryRow label={t("booking.checkout.temple")} value={loc(temple.name)} />
        <SummaryRow label={t("booking.checkout.dateTime")} value={fmt.dateTime(slotAt)} />
        <SummaryRow label={t("booking.checkout.devotee")} value={draft.devoteeName.trim()} />
        {!!draft.gotra.trim() && <SummaryRow label={t("booking.checkout.gotra")} value={draft.gotra.trim()} />}
        {seva.kind === "grah_pravesh" && <SummaryRow label={t("booking.receipt.address")} value={draft.address.trim()} />}
        <View style={{ borderTopWidth: 1, borderTopColor: tokens.colors.border_default, paddingTop: S.sm }}>
          <SummaryRow label={t("booking.checkout.total")} value={amount} strong />
        </View>
      </Card>

      {held && draft.reservedAt !== null && <HoldCountdown reservedAt={draft.reservedAt} onExpire={onExpire} />}

      {choosesOutcome && (
        <Card flat style={{ gap: S.sm, backgroundColor: tokens.colors.bg_subtle }}>
          <AppText variant="caption" tone="secondary">{t("booking.checkout.mockOutcome")}</AppText>
          <View style={{ flexDirection: "row", gap: S.sm }}>
            <Chip label={t("booking.checkout.outcomeSuccess")} selected={outcome === "success"} onPress={() => setOutcome("success")} />
            <Chip label={t("booking.checkout.outcomeFailure")} selected={outcome === "failure"} onPress={() => setOutcome("failure")} />
          </View>
        </Card>
      )}

      {lostHold ? (
        <Button label={t("booking.checkout.chooseAgain")} onPress={() => router.back()} />
      ) : (
        <Button
          label={processing ? t("booking.checkout.processing") : t("booking.checkout.payUpi", { amount })}
          onPress={pay}
          loading={processing}
        />
      )}
      <AppText variant="caption" tone="muted" style={{ textAlign: "center" }}>{t("booking.checkout.mockNote")}</AppText>
    </Screen>
  );
}

/** UPI checkout always renders in neutral colours, whatever the day's lucky colour. */
export function CheckoutScreen() {
  return (
    <ThemeScope freezeTheme>
      <Checkout />
    </ThemeScope>
  );
}
