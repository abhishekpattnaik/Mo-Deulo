import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { shareCard } from "@/core/share";
import { AppText, Card, Gradient, IconButton } from "@/core/ui";

const S = tokens.spacing;
const SWATCH = 52;
const RING = 3;

const SOURCE_KEY = {
  panji: "today.luckySourcePanji",
  weekday: "today.luckySourceWeekday",
  preview: "today.luckySourcePreview",
} as const;

/** Today's lucky colour. Hidden when the Lucky Colour theme is switched off. */
export const LuckyColourCard = React.memo(function LuckyColourCard() {
  const { t } = useTranslation();
  const { colors, accent, luckyKey, luckySource } = useTheme();
  if (!luckyKey || luckySource === "off") return null;
  return (
    <Card variant="tinted" style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
      <View style={[
        {
          width: SWATCH, height: SWATCH, borderRadius: SWATCH / 2, backgroundColor: accent.accent_primary,
          borderWidth: RING, borderColor: colors.bg_surface,
        },
        shadow("card"),
      ]}>
        <Gradient fill name="sheen" style={{ borderRadius: SWATCH / 2 }} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="caption" tone="secondary">{t("today.luckyTitle")}</AppText>
        <AppText variant="title_md" tone="accent">{t(`lucky.${luckyKey}`)}</AppText>
        <AppText variant="caption" tone="muted">{t(SOURCE_KEY[luckySource])}</AppText>
      </View>
      <IconButton icon="share-social-outline" label={t("common.share")} onPress={() => void shareCard(t("today.luckyTitle"), [t(`lucky.${luckyKey}`)])} />
    </Card>
  );
});
