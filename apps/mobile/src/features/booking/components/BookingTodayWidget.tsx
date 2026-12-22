import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Gradient, PressableScale } from "@/core/ui";

const S = tokens.spacing;
const R = tokens.radius.card;
const MIN_HEIGHT = 64;
const SUB_OPACITY = 0.9;

/** The main call to action on Today, in the day's accent colour. */
export const BookingTodayWidget = React.memo(function BookingTodayWidget() {
  const { t } = useTranslation();
  const router = useRouter();
  const { accent } = useTheme();
  return (
    <PressableScale
      onPress={() => router.navigate(ROUTES.book)}
      accessibilityRole="button"
      style={[
        {
          backgroundColor: accent.accent_primary, borderRadius: R, minHeight: MIN_HEIGHT,
          paddingVertical: S.md - S.xxs, paddingHorizontal: S.md,
          flexDirection: "row", alignItems: "center", gap: S.md,
        },
        shadow("raised"),
      ]}
    >
      <Gradient fill name="sheen" style={{ borderRadius: R }} />
      <Ionicons name="flower" size={S.lg + S.xs} color={accent.on_accent_text} />
      <View style={{ flex: 1 }}>
        <AppText variant="title_md" tone="onAccent">{t("booking.book.title")}</AppText>
        <AppText variant="caption" tone="onAccent" style={{ opacity: SUB_OPACITY }}>{t("booking.book.hint")}</AppText>
      </View>
      <Ionicons name="arrow-forward" size={S.md + S.xs} color={accent.on_accent_text} />
    </PressableScale>
  );
});
