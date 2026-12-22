import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { Booking } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { templeById, useLocalized } from "@/core/catalog";
import { formatMoney, useDateFormat } from "@/core/format";
import { BrandFooter, Card, SummaryRow } from "@/core/ui";
import { panditById, sevaById, useBookingCatalog } from "../data/sevas";

const S = tokens.spacing;

/** Receipt body shared by the confirmation screen and booking details. Render inside freezeTheme. */
export const BookingReceiptCard = React.memo(function BookingReceiptCard({ booking }: { booking: Booking }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const fmt = useDateFormat();
  useBookingCatalog();
  const seva = sevaById(booking.seva_id);
  const temple = templeById(booking.temple_id);
  const pandit = panditById(booking.pandit_id);
  const unpaid = booking.payment_status === "failed" || booking.payment_status === "pending";
  return (
    <>
      <Card style={{ gap: S.sm }}>
        <SummaryRow label={t("booking.receipt.bookingId")} value={booking.id} />
        {seva && <SummaryRow label={t("booking.checkout.seva")} value={loc(seva.name)} />}
        {temple && <SummaryRow label={t("booking.checkout.temple")} value={loc(temple.name)} />}
        <SummaryRow label={t("booking.checkout.dateTime")} value={fmt.dateTime(booking.slot_at)} />
        <SummaryRow label={t("booking.checkout.devotee")} value={booking.devotee_name} />
        {!!booking.gotra && <SummaryRow label={t("booking.checkout.gotra")} value={booking.gotra} />}
        {!!booking.address && <SummaryRow label={t("booking.receipt.address")} value={booking.address} />}
        {pandit && <SummaryRow label={t("booking.receipt.pandit")} value={loc(pandit.name)} />}
        <View style={{ borderTopWidth: 1, borderTopColor: tokens.colors.border_default, paddingTop: S.sm, gap: S.sm }}>
          <SummaryRow
            label={t(unpaid ? "booking.checkout.total" : "booking.receipt.amountPaid")}
            value={formatMoney(booking.amount_paise)}
            strong
          />
          <SummaryRow label={t("booking.receipt.payment")} value={t(`booking.status.payment.${booking.payment_status}`)} />
          {booking.fulfilment_status && (
            <SummaryRow label={t("booking.receipt.ritualStatus")} value={t(`booking.status.fulfilment.${booking.fulfilment_status}`)} />
          )}
        </View>
      </Card>
      <BrandFooter />
    </>
  );
});
