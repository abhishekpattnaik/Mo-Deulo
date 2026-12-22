import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { fulfilmentTone, isUpcoming, paymentTone } from "@/components/bookingStatus";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { formatMoney, useDateFormat } from "@/components/format";
import { MockBadge } from "@/components/MockBadge";
import { PressableScale } from "@/components/PressableScale";
import { StatusPill } from "@/components/StatusPill";
import { useLocalized } from "@/components/useLocalized";
import { isMockBooking } from "@/mocks/bookings";
import { sevas } from "@/mocks/sevas";
import { temples } from "@/mocks/temples";
import { useBooking } from "@/state/booking";
import { useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;

export default function MyBookings() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const fmt = useDateFormat();
  const { colors } = useTheme();
  const { bookings } = useBooking();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

  const list = useMemo(() => {
    const now = Date.now();
    const time = (iso: string) => new Date(iso).getTime();
    return tab === "upcoming"
      ? bookings.filter((b) => isUpcoming(b, now)).sort((a, b) => time(a.slot_at) - time(b.slot_at)) // soonest first
      : bookings.filter((b) => !isUpcoming(b, now)).sort((a, b) => time(b.slot_at) - time(a.slot_at)); // latest first
  }, [bookings, tab]);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScrollView contentContainerStyle={{ padding: S.md, gap: S.md, paddingBottom: S.xl }}>
        <AppText variant="title_lg">{t("bookings.title")}</AppText>
        <View style={{ flexDirection: "row", gap: S.sm }}>
          <Chip label={t("bookings.upcoming")} selected={tab === "upcoming"} onPress={() => setTab("upcoming")} />
          <Chip label={t("bookings.past")} selected={tab === "past"} onPress={() => setTab("past")} />
        </View>

        {list.length === 0 && (
          <View style={{ gap: S.md, paddingTop: S.lg }}>
            <AppText tone="secondary" style={{ textAlign: "center" }}>
              {t(tab === "upcoming" ? "bookings.emptyUpcoming" : "bookings.emptyPast")}
            </AppText>
            {tab === "upcoming" && <Button label={t("today.bookSeva")} onPress={() => router.navigate("/book")} />}
          </View>
        )}

        {list.map((b) => {
          const seva = sevas.find((s) => s.id === b.seva_id);
          const temple = temples.find((x) => x.id === b.temple_id);
          return (
            <PressableScale
              key={b.id}
              onPress={() => router.push({ pathname: "/booking/[bookingId]", params: { bookingId: b.id } })}
              accessibilityRole="button"
            >
              <Card style={{ gap: S.sm }}>
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: S.sm }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="title_md">{seva ? loc(seva.name) : b.seva_id}</AppText>
                    {temple && <AppText variant="caption" tone="secondary">{loc(temple.name)}</AppText>}
                    <AppText variant="caption" tone="secondary">{fmt.dateTime(b.slot_at)}</AppText>
                  </View>
                  <AppText variant="price">{formatMoney(b.amount_paise)}</AppText>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: S.sm }}>
                  <StatusPill label={t(`status.payment.${b.payment_status}`)} tone={paymentTone(b.payment_status)} />
                  {b.fulfilment_status && (
                    <StatusPill label={t(`status.fulfilment.${b.fulfilment_status}`)} tone={fulfilmentTone(b.fulfilment_status)} />
                  )}
                  <View style={{ flex: 1 }} />
                  {isMockBooking(b.id) && <MockBadge />}
                  <Ionicons name="chevron-forward" size={18} color={colors.text_muted} />
                </View>
              </Card>
            </PressableScale>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
