import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import React from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import type { FulfilmentStatus } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { BookingReceiptCard } from "@/components/BookingReceiptCard";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { MockBadge } from "@/components/MockBadge";
import { ScreenHeader } from "@/components/ScreenHeader";
import { isMockBooking } from "@/mocks/bookings";
import { useBooking } from "@/state/booking";
import { ThemeScope, useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;
const TRACK: FulfilmentStatus[] = ["awaiting_trust", "accepted", "assigned_to_pandit", "completed"];

/** Sample reschedule: same time of day, three days from now. The trust proposes the real time in Phase 3. */
function mockNewTime(previous: string): string {
  const old = new Date(previous);
  const next = new Date();
  next.setDate(next.getDate() + 3);
  next.setHours(old.getHours(), old.getMinutes(), 0, 0);
  return next.toISOString();
}

function Note({ text, tone }: { text: string; tone: "error" | "info" }) {
  const { colors } = useTheme();
  const error = tone === "error";
  return (
    <View style={{
      backgroundColor: error ? "#FEF2F2" : colors.bg_subtle, borderColor: error ? "#FCA5A5" : colors.border_default,
      borderWidth: 1, borderRadius: tokens.radius.button, padding: S.md - 4,
    }}>
      <AppText style={{ color: error ? colors.status_error : colors.text_secondary }}>{text}</AppText>
    </View>
  );
}

/** Ritual track: AWAITING_TRUST → ACCEPTED → ASSIGNED_TO_PANDIT → COMPLETED, with MISSED as a branch. */
function RitualTrack({ status }: { status: FulfilmentStatus }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const missed = status === "missed";
  // A missed ritual had reached the pandit stage; show the first three steps as passed.
  const reached = missed ? 2 : TRACK.indexOf(status);
  const steps: { key: FulfilmentStatus; state: "done" | "current" | "todo" | "missed" }[] = TRACK.map((key, i) => ({
    key,
    state: i < reached || (i === reached && (status === "completed" || missed)) ? "done" : i === reached ? "current" : "todo",
  }));
  if (missed) steps[3] = { key: "missed", state: "missed" };

  return (
    <View>
      {steps.map((s, i) => {
        const color =
          s.state === "done" ? colors.status_success
          : s.state === "missed" ? colors.status_error
          : s.state === "current" ? colors.text_primary
          : colors.border_default;
        return (
          <View key={s.key} style={{ flexDirection: "row", gap: S.md - 4 }}>
            <View style={{ alignItems: "center", width: 22 }}>
              <Ionicons
                name={s.state === "done" ? "checkmark-circle" : s.state === "missed" ? "close-circle" : s.state === "current" ? "radio-button-on" : "ellipse-outline"}
                size={22}
                color={color}
              />
              {i < steps.length - 1 && <View style={{ width: 2, flex: 1, minHeight: 14, backgroundColor: colors.border_default }} />}
            </View>
            <AppText
              tone={s.state === "todo" ? "muted" : "primary"}
              variant={s.state === "current" || s.state === "missed" ? "title_md" : "body"}
              style={[{ flex: 1, paddingBottom: S.sm }, s.state === "missed" && { color: colors.status_error }]}
            >
              {t(`status.fulfilment.${s.key}`)}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

function Details() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { bookings, updateBooking } = useBooking();
  const booking = bookings.find((b) => b.id === bookingId);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScreenHeader title={t("bookings.details")} right={booking && isMockBooking(booking.id) ? <MockBadge /> : undefined} />
      <ScrollView contentContainerStyle={{ padding: S.md, paddingTop: S.sm, gap: S.md, paddingBottom: S.xl }}>
        {!booking ? (
          <AppText tone="secondary">{t("bookings.notFound")}</AppText>
        ) : (
          <>
            {booking.payment_status === "failed" && <Note tone="error" text={t("bookings.failedNote")} />}
            {booking.payment_status === "refund_pending" && <Note tone="info" text={t("bookings.refundPendingNote")} />}
            {booking.payment_status === "refunded" && <Note tone="info" text={t("bookings.refundedNote")} />}

            {booking.fulfilment_status && (
              <Card style={{ gap: S.sm }}>
                <AppText variant="title_md">{t("bookings.ritualProgress")}</AppText>
                <RitualTrack status={booking.fulfilment_status} />
              </Card>
            )}

            {/* MISSED + still PAID: reschedule needs the devotee's OK, otherwise refund. */}
            {booking.fulfilment_status === "missed" && booking.payment_status === "paid" && (
              <View style={{ gap: S.sm }}>
                <Note tone="error" text={t("bookings.missedNote")} />
                <Button label={t("bookings.acceptReschedule")} onPress={() => updateBooking(booking.id, { fulfilment_status: "accepted", slot_at: mockNewTime(booking.slot_at) })} />
                <Button label={t("bookings.requestRefund")} variant="secondary" onPress={() => updateBooking(booking.id, { payment_status: "refund_pending" })} />
                <AppText variant="caption" tone="muted" style={{ textAlign: "center" }}>{t("bookings.sampleAction")}</AppText>
              </View>
            )}

            <BookingReceiptCard booking={booking} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Receipts, refund and error states always render in neutral colours. */
export default function BookingDetailsScreen() {
  return (
    <ThemeScope freezeTheme>
      <Details />
    </ThemeScope>
  );
}
