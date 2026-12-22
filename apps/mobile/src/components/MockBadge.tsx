import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "./AppText";

/** Shown wherever placeholder data is rendered. Uses status colours, never the lucky accent. */
export function MockBadge() {
  const { t } = useTranslation();
  return (
    <View style={{
      alignSelf: "flex-start", backgroundColor: "#FEF3C7", borderRadius: tokens.radius.pill,
      paddingHorizontal: tokens.spacing.sm, paddingVertical: 2,
    }}>
      <AppText variant="caption" style={{ color: tokens.colors.status_warning }}>{t("common.mockData")}</AppText>
    </View>
  );
}
