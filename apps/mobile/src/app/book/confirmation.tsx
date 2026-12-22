import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { BookingReceiptCard } from "@/components/BookingReceiptCard";
import { MockBadge } from "@/components/MockBadge";
import { useBooking } from "@/state/booking";
import { ThemeScope, useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;

function Receipt() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { bookings } = useBooking();

  const booking = bookings.find((b) => b.id === bookingId);

  const leave = (toBookings: boolean) => {
    router.dismissAll(); // back to the tabs
    if (toBookings) router.navigate("/bookings");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScrollView contentContainerStyle={{ padding: S.md, gap: S.md, paddingBottom: S.xl }}>
        {!booking ? (
          <AppText tone="secondary">{t("checkout.nothingToPay")}</AppText>
        ) : (
          <>
            <View style={{ alignItems: "center", gap: S.sm, paddingTop: S.lg }}>
              <Ionicons name="checkmark-circle" size={64} color={colors.status_success} />
              <AppText variant="title_lg" style={{ textAlign: "center" }}>{t("receipt.title")}</AppText>
              <View style={{ alignSelf: "center" }}><MockBadge /></View>
            </View>

            <BookingReceiptCard booking={booking} />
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
