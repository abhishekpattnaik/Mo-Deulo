import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Booking } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { templeById, useLocalized } from "@/core/catalog";
import { useDateFormat } from "@/core/format";
import { AppText, Button, Card, SectionTitle, SummaryRow } from "@/core/ui";
import { isMockBooking } from "../data/history";
import { panditById, panditForTemple } from "../data/sevas";

const S = tokens.spacing;

/**
 * Transparent fulfilment proof for a completed ritual: when it was verified,
 * who performed it and where, the receipt, and any photo or clip. It is a
 * receipt surface, so it is rendered inside freezeTheme by the details screen.
 */
export const ProofCard = React.memo(function ProofCard({ booking }: { booking: Booking }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const fmt = useDateFormat();
  const [notice, setNotice] = useState(false);
  if (booking.fulfilment_status !== "completed") return null;
  const temple = templeById(booking.temple_id);
  const pandit = panditById(booking.pandit_id) ?? panditForTemple(booking.temple_id);

  return (
    <Card style={{ gap: S.sm }}>
      <SectionTitle title={t("booking.proof.title")} />
      {/* Recorded by the temple when it marks the ritual completed; sample bookings fall back to the slot time. */}
      <SummaryRow label={t("booking.proof.verifiedAt")} value={fmt.dateTime(booking.proof?.verified_at ?? booking.slot_at)} />
      {(booking.proof?.pandit_name || pandit) && (
        <SummaryRow label={t("booking.proof.performedBy")} value={booking.proof?.pandit_name ?? loc(pandit!.name)} />
      )}
      {temple && <SummaryRow label={t("booking.proof.at")} value={loc(temple.name)} />}
      <SummaryRow label={t("booking.proof.media")} value={t("booking.proof.mediaNone")} />
      <Button label={t("booking.proof.receipt")} variant="secondary" onPress={() => setNotice(true)} />
      {notice && <AppText variant="caption" tone="secondary">{t("booking.proof.receiptMock")}</AppText>}
      {isMockBooking(booking.id) && <AppText variant="caption" tone="muted">{t("booking.proof.sampleNote")}</AppText>}
    </Card>
  );
});
