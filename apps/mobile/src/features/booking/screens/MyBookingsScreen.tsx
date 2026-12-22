import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { FlatList, View } from "react-native";
import { useTranslation } from "react-i18next";
import type { Booking } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { templeById, useLocalized } from "@/core/catalog";
import { formatMoney, useDateFormat } from "@/core/format";
import { AppText, Button, Card, Chip, IconTile, MockBadge, PressableScale, Screen, StatusPill, useBottomSpace } from "@/core/ui";
import { isMockBooking } from "../data/history";
import { sevaById, useBookingCatalog } from "../data/sevas";
import { useBookings } from "../state/BookingProvider";
import { fulfilmentTone, isUpcoming, paymentTone } from "../status";

const S = tokens.spacing;
const CHEVRON = 18;
const time = (iso: string) => new Date(iso).getTime();

// Memoised: a status change re-renders one row, not the whole list.
const BookingRow = React.memo(function BookingRow({ booking, onOpen }: { booking: Booking; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const fmt = useDateFormat();
  const seva = sevaById(booking.seva_id);
  const temple = templeById(booking.temple_id);
  return (
    <PressableScale onPress={() => onOpen(booking.id)} accessibilityRole="button">
      <Card style={{ gap: S.sm }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: S.sm }}>
          <View style={{ flex: 1, gap: S.xxs }}>
            <AppText variant="title_md">{seva ? loc(seva.name) : booking.seva_id}</AppText>
            {temple && <AppText variant="caption" tone="secondary">{loc(temple.name)}</AppText>}
            <AppText variant="caption" tone="secondary">{fmt.dateTime(booking.slot_at)}</AppText>
          </View>
          <AppText variant="price">{formatMoney(booking.amount_paise)}</AppText>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: S.sm }}>
          <StatusPill label={t(`booking.status.payment.${booking.payment_status}`)} tone={paymentTone(booking.payment_status)} />
          {booking.fulfilment_status && (
            <StatusPill label={t(`booking.status.fulfilment.${booking.fulfilment_status}`)} tone={fulfilmentTone(booking.fulfilment_status)} />
          )}
          <View style={{ flex: 1 }} />
          {isMockBooking(booking.id) && <MockBadge />}
          <Ionicons name="chevron-forward" size={CHEVRON} color={tokens.colors.text_muted} />
        </View>
      </Card>
    </PressableScale>
  );
});

const Separator = () => <View style={{ height: S.sm }} />;

export function MyBookingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const bottomSpace = useBottomSpace();
  const { bookings, loading, refresh } = useBookings();
  useBookingCatalog(); // re-render when the server's seva names arrive
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => { setRefreshing(true); await refresh(); setRefreshing(false); }, [refresh]);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

  const list = useMemo(() => {
    const now = Date.now();
    return tab === "upcoming"
      ? bookings.filter((b) => isUpcoming(b, now)).sort((a, b) => time(a.slot_at) - time(b.slot_at)) // soonest first
      : bookings.filter((b) => !isUpcoming(b, now)).sort((a, b) => time(b.slot_at) - time(a.slot_at)); // latest first
  }, [bookings, tab]);

  const open = useCallback(
    (bookingId: string) => router.push({ pathname: ROUTES.bookingDetails, params: { bookingId } }),
    [router],
  );
  const renderItem = useCallback(({ item }: { item: Booking }) => <BookingRow booking={item} onOpen={open} />, [open]);

  return (
    <Screen scroll={false} bleed>
      <FlatList
        data={list}
        keyExtractor={(b) => b.id}
        renderItem={renderItem}
        ItemSeparatorComponent={Separator}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={{ padding: S.md, paddingBottom: bottomSpace }}
        ListHeaderComponent={
          <View style={{ gap: S.md, paddingBottom: S.md }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
              <IconTile icon="receipt" gradient="feature_booking" />
              <AppText variant="title_lg" style={{ flex: 1 }}>{t("booking.list.title")}</AppText>
            </View>
            <View style={{ flexDirection: "row", gap: S.sm }}>
              <Chip label={t("booking.list.upcoming")} selected={tab === "upcoming"} onPress={() => setTab("upcoming")} />
              <Chip label={t("booking.list.past")} selected={tab === "past"} onPress={() => setTab("past")} />
            </View>
          </View>
        }
        ListEmptyComponent={loading ? undefined : (
          <View style={{ gap: S.md, paddingTop: S.lg }}>
            <AppText tone="secondary" style={{ textAlign: "center" }}>
              {t(tab === "upcoming" ? "booking.list.emptyUpcoming" : "booking.list.emptyPast")}
            </AppText>
            {tab === "upcoming" && <Button label={t("booking.book.title")} onPress={() => router.navigate(ROUTES.book)} />}
          </View>
        )}
      />
    </Screen>
  );
}
