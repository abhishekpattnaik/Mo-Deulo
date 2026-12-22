import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { AppText, Button, Chip } from "@/core/ui";
import { BookingRow } from "../screens/MyBookingsScreen";
import { useBookingCatalog } from "../data/sevas";
import { useBookings } from "../state/BookingProvider";
import { isUpcoming } from "../status";

const S = tokens.spacing;
const time = (iso: string) => new Date(iso).getTime();

/**
 * My Bookings as a tab of Profile: the same rows as the full screen, laid out
 * plainly so they sit inside Profile's own scrolling. Tapping a booking opens
 * its details, with its receipt and any proof photo. Bookings are the
 * devotee's own and are never part of a public profile.
 */
export function BookingsPanel() {
  const { t } = useTranslation();
  const router = useRouter();
  const { bookings, loading } = useBookings();
  useBookingCatalog(); // re-render when the server's seva names arrive
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const list = useMemo(() => {
    const now = Date.now();
    return tab === "upcoming"
      ? bookings.filter((b) => isUpcoming(b, now)).sort((a, b) => time(a.slot_at) - time(b.slot_at))
      : bookings.filter((b) => !isUpcoming(b, now)).sort((a, b) => time(b.slot_at) - time(a.slot_at));
  }, [bookings, tab]);
  const open = useCallback((bookingId: string) => router.push({ pathname: ROUTES.bookingDetails, params: { bookingId } }), [router]);

  return (
    <View style={{ padding: S.md, gap: S.sm }}>
      <View style={{ flexDirection: "row", gap: S.sm }}>
        <Chip label={t("booking.list.upcoming")} selected={tab === "upcoming"} onPress={() => setTab("upcoming")} />
        <Chip label={t("booking.list.past")} selected={tab === "past"} onPress={() => setTab("past")} />
      </View>
      {list.map((booking) => <BookingRow key={booking.id} booking={booking} onOpen={open} />)}
      {list.length === 0 && !loading ? (
        <View style={{ gap: S.md, paddingTop: S.md }}>
          <AppText tone="secondary" style={{ textAlign: "center" }}>{t(tab === "upcoming" ? "booking.list.emptyUpcoming" : "booking.list.emptyPast")}</AppText>
          {tab === "upcoming" ? <Button label={t("booking.book.title")} onPress={() => router.navigate(ROUTES.book)} /> : null}
        </View>
      ) : null}
    </View>
  );
}
