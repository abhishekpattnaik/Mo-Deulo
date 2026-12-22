import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { useTheme } from "@/theme/ThemeProvider";
import { AppText } from "./AppText";

export function Placeholder({ titleKey }: { titleKey: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: tokens.spacing.lg, gap: tokens.spacing.sm }}>
        <AppText variant="title_lg">{t(titleKey)}</AppText>
        <AppText tone="muted" style={{ textAlign: "center" }}>{t("common.comingSoon")}</AppText>
      </View>
    </SafeAreaView>
  );
}
