import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { ThemeScope } from "@/core/theme/ThemeProvider";
import { AppText, Button, MockBadge, Screen } from "@/core/ui";
import { BookingReceiptCard } from "../components/BookingReceiptCard";
import { useBookings } from "../state/BookingProvider";

const S = tokens.spacing;
const TICK_SIZE = 64;
const ALL_EDGES = ["top", "bottom"] as const;

function Receipt() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const { bookings } = useBookings();
  const booking = bookings.find((b) => b.id === bookingId);

  const leave = (toBookings: boolean) => {
    router.dismissAll(); // back to the tabs
    if (toBookings) router.navigate(ROUTES.bookings);
  };

  return (
    <Screen edges={[...ALL_EDGES]}>
      {!booking ? (
        <AppText tone="secondary">{t("booking.checkout.nothingToPay")}</AppText>
      ) : (
        <>
          <View style={{ alignItems: "center", gap: S.sm, paddingTop: S.lg }}>
            <Ionicons name="checkmark-circle" size={TICK_SIZE} color={tokens.colors.status_success} />
            <AppText variant="title_lg" style={{ textAlign: "center" }}>{t("booking.receipt.title")}</AppText>
            <View style={{ alignSelf: "center" }}><MockBadge /></View>
          </View>
          <BookingReceiptCard booking={booking} />
        </>
      )}
      <Button label={t("booking.receipt.viewBookings")} onPress={() => leave(true)} />
      <Button label={t("booking.receipt.done")} variant="secondary" onPress={() => leave(false)} />
    </Screen>
  );
}

/** Payment receipts always render in neutral colours. */
export function ConfirmationScreen() {
  return (
    <ThemeScope freezeTheme>
      <Receipt />
    </ThemeScope>
  );
}
