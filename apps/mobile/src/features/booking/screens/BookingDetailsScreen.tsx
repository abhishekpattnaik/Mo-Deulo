import { useLocalSearchParams } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { BOOKING } from "@/config";
import { ThemeScope } from "@/core/theme/ThemeProvider";
import { AppText, Button, Card, MockBadge, Notice, Screen, ScreenHeader } from "@/core/ui";
import { BookingReceiptCard } from "../components/BookingReceiptCard";
import { ProofCard } from "../components/ProofCard";
import { RitualTrack } from "../components/RitualTrack";
import { isMockBooking } from "../data/history";
import { useBookings } from "../state/BookingProvider";

const S = tokens.spacing;

/** Sample reschedule: same time of day, BOOKING.mockRescheduleDays from now. The trust proposes the real time in Phase 3. */
function mockNewTime(previous: string): string {
  const old = new Date(previous);
  const next = new Date();
  next.setDate(next.getDate() + BOOKING.mockRescheduleDays);
  next.setHours(old.getHours(), old.getMinutes(), 0, 0);
  return next.toISOString();
}

function Details() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { t } = useTranslation();
  const { bookings, canSimulate, updateBooking } = useBookings();
  const booking = bookings.find((b) => b.id === bookingId);

  return (
    <Screen header={<ScreenHeader title={t("booking.list.details")} right={booking && isMockBooking(booking.id) ? <MockBadge /> : undefined} />}>
      {!booking ? (
        <AppText tone="secondary">{t("booking.list.notFound")}</AppText>
      ) : (
        <>
          {booking.payment_status === "failed" && <Notice tone="error" text={t("booking.list.failedNote")} />}
          {booking.payment_status === "refund_pending" && <Notice tone="info" text={t("booking.list.refundPendingNote")} />}
          {booking.payment_status === "refunded" && <Notice tone="info" text={t("booking.list.refundedNote")} />}

          {booking.fulfilment_status && (
            <Card style={{ gap: S.sm }}>
              <AppText variant="title_md">{t("booking.list.ritualProgress")}</AppText>
              <RitualTrack status={booking.fulfilment_status} />
            </Card>
          )}

          {/* MISSED and still PAID: a reschedule needs the devotee's OK, otherwise refund. */}
          {booking.fulfilment_status === "missed" && booking.payment_status === "paid" && (
            <View style={{ gap: S.sm }}>
              <Notice tone="error" text={t("booking.list.missedNote")} />
              {canSimulate && <Button
                label={t("booking.list.acceptReschedule")}
                onPress={() => updateBooking(booking.id, { fulfilment_status: "accepted", slot_at: mockNewTime(booking.slot_at) })}
              />}
              {canSimulate && <Button
                label={t("booking.list.requestRefund")}
                variant="secondary"
                onPress={() => updateBooking(booking.id, { payment_status: "refund_pending" })}
              />}
              {canSimulate && <AppText variant="caption" tone="muted" style={{ textAlign: "center" }}>{t("booking.list.sampleAction")}</AppText>}
            </View>
          )}

          <ProofCard booking={booking} />
          <BookingReceiptCard booking={booking} />
        </>
      )}
    </Screen>
  );
}

/** Receipts, refund and error states always render in neutral colours. */
export function BookingDetailsScreen() {
  return (
    <ThemeScope freezeTheme>
      <Details />
    </ThemeScope>
  );
}
