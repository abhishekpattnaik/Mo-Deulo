import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { shadow } from "@/core/theme/shadow";
import { AppText, Gradient, KalashIcon, Mandala, PressableScale } from "@/core/ui";

const S = tokens.spacing;
const C = tokens.colors;
const R = tokens.radius.card;
const KALASH = 44;
const PLATE = 60;
const GO = 40;
const WATERMARK = 190;
const SUB_OPACITY = 0.92;

/**
 * The Dashboard's call to action: book a seva. A saffron gradient with a
 * faint mandala, a kalash, and a round arrow. The gradient is a fixed brand
 * one from the tokens, so it does not change with the lucky colour.
 */
export const BookingTodayWidget = React.memo(function BookingTodayWidget() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <PressableScale onPress={() => router.navigate(ROUTES.book)} accessibilityRole="button" style={[{ borderRadius: R }, shadow("raised")]}>
      <View style={{ borderRadius: R, overflow: "hidden", padding: S.md, flexDirection: "row", alignItems: "center", gap: S.md }}>
        <Gradient fill name="saffron_cta" />
        <Mandala size={WATERMARK} style={{ position: "absolute", right: -WATERMARK / 4, top: -WATERMARK / 3 }} />
        <View style={{ width: PLATE, height: PLATE, borderRadius: PLATE / 2, alignItems: "center", justifyContent: "center", backgroundColor: C.glass_on_dark, borderWidth: 1, borderColor: C.glass_on_dark_border }}>
          <KalashIcon size={KALASH} color={C.on_dark} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="title_lg" tone="onDark">{t("booking.book.title")}</AppText>
          <AppText variant="caption" tone="onDark" style={{ opacity: SUB_OPACITY }}>{t("booking.book.hint")}</AppText>
        </View>
        <View style={[{ width: GO, height: GO, borderRadius: GO / 2, alignItems: "center", justifyContent: "center", backgroundColor: C.on_dark }, shadow("soft")]}>
          <Ionicons name="chevron-forward" size={GO / 2} color={tokens.brand.default_accent} />
        </View>
      </View>
    </PressableScale>
  );
});
