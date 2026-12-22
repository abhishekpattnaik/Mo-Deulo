import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { Booking } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { pandits, sevas } from "@/mocks/sevas";
import { temples } from "@/mocks/temples";
import { useTheme } from "@/theme/ThemeProvider";
import { AppText } from "./AppText";
import { Card } from "./Card";
import { formatMoney, useDateFormat } from "./format";
import { SummaryRow } from "./SummaryRow";
import { useLocalized } from "./useLocalized";

/** Receipt body shared by the confirmation screen and booking details. Render inside freezeTheme. */
export function BookingReceiptCard({ booking }: { booking: Booking }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const fmt = useDateFormat();
  const { colors } = useTheme();
  const seva = sevas.find((s) => s.id === booking.seva_id);
  const temple = temples.find((x) => x.id === booking.temple_id);
  const pandit = pandits.find((p) => p.id === booking.pandit_id);
  const S = tokens.spacing;
  return (
    <>
      <Card style={{ gap: S.sm }}>
        <SummaryRow label={t("receipt.bookingId")} value={booking.id} />
        {seva && <SummaryRow label={t("checkout.seva")} value={loc(seva.name)} />}
        {temple && <SummaryRow label={t("checkout.temple")} value={loc(temple.name)} />}
        <SummaryRow label={t("checkout.dateTime")} value={fmt.dateTime(booking.slot_at)} />
        <SummaryRow label={t("checkout.devotee")} value={booking.devotee_name} />
        {!!booking.gotra && <SummaryRow label={t("checkout.gotra")} value={booking.gotra} />}
        {!!booking.address && <SummaryRow label={t("receipt.address")} value={booking.address} />}
        {pandit && <SummaryRow label={t("receipt.pandit")} value={loc(pandit.name)} />}
        <View style={{ borderTopWidth: 1, borderTopColor: colors.border_default, paddingTop: S.sm, gap: S.sm }}>
          <SummaryRow
            label={t(booking.payment_status === "failed" || booking.payment_status === "pending" ? "checkout.total" : "receipt.amountPaid")}
            value={formatMoney(booking.amount_paise)}
            strong
          />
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
  );
}
