import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { formatMoney, useDateFormat } from "@/components/format";
import { MockBadge } from "@/components/MockBadge";
import { SummaryRow } from "@/components/SummaryRow";
import { useLocalized } from "@/components/useLocalized";
import { pandits, sevas } from "@/mocks/sevas";
import { temples } from "@/mocks/temples";
import { useBooking } from "@/state/booking";
import { ThemeScope, useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;

function Receipt() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const fmt = useDateFormat();
  const { colors } = useTheme();
  const { bookings } = useBooking();

  const booking = bookings.find((b) => b.id === bookingId);
  const seva = sevas.find((s) => s.id === booking?.seva_id);
  const temple = temples.find((x) => x.id === booking?.temple_id);
  const pandit = pandits.find((p) => p.id === booking?.pandit_id);

  const leave = (toBookings: boolean) => {
    router.dismissAll(); // back to the tabs
    if (toBookings) router.navigate("/bookings");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScrollView contentContainerStyle={{ padding: S.md, gap: S.md, paddingBottom: S.xl }}>
        {!booking || !seva || !temple ? (
          <AppText tone="secondary">{t("checkout.nothingToPay")}</AppText>
        ) : (
          <>
            <View style={{ alignItems: "center", gap: S.sm, paddingTop: S.lg }}>
              <Ionicons name="checkmark-circle" size={64} color={colors.status_success} />
              <AppText variant="title_lg" style={{ textAlign: "center" }}>{t("receipt.title")}</AppText>
              <View style={{ alignSelf: "center" }}><MockBadge /></View>
            </View>

            <Card style={{ gap: S.sm }}>
              <SummaryRow label={t("receipt.bookingId")} value={booking.id} />
              <SummaryRow label={t("checkout.seva")} value={loc(seva.name)} />
              <SummaryRow label={t("checkout.temple")} value={loc(temple.name)} />
              <SummaryRow label={t("checkout.dateTime")} value={fmt.dateTime(booking.slot_at)} />
              <SummaryRow label={t("checkout.devotee")} value={booking.devotee_name} />
              {!!booking.gotra && <SummaryRow label={t("checkout.gotra")} value={booking.gotra} />}
              {!!booking.address && <SummaryRow label={t("receipt.address")} value={booking.address} />}
              {pandit && <SummaryRow label={t("receipt.pandit")} value={loc(pandit.name)} />}
              <View style={{ borderTopWidth: 1, borderTopColor: colors.border_default, paddingTop: S.sm, gap: S.sm }}>
                <SummaryRow label={t("receipt.amountPaid")} value={formatMoney(booking.amount_paise)} strong />
                <SummaryRow label={t("receipt.payment")} value={t(`status.payment.${booking.payment_status}`)} />
                {booking.fulfilment_status && (
                  <SummaryRow label={t("receipt.ritualStatus")} value={t(`status.fulfilment.${booking.fulfilment_status}`)} />
                )}
              </View>
            </Card>

            {/* Official footer text is the same in every language. */}
            <AppText variant="caption" tone="muted" script="en" style={{ textAlign: "center" }}>
              Booked via Mo Deula (<AppText variant="caption" tone="muted" script="or">ମୋ ଦେଉଳ</AppText>)
            </AppText>
          </>
        )}

        <Button label={t("receipt.viewBookings")} onPress={() => leave(true)} />
        <Button label={t("receipt.done")} variant="secondary" onPress={() => leave(false)} />
      </ScrollView>
    </SafeAreaView>
  );
}

/** Payment receipts always render in neutral colours. */
export default function ConfirmationScreen() {
  return (
    <ThemeScope freezeTheme>
      <Receipt />
    </ThemeScope>
  );
}
