import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { DarshanState } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "./AppText";

/** Status colours are fixed tokens: the LIVE badge is never lucky-tinted. */
export function DarshanBadge({ state }: { state: DarshanState }) {
  const { t } = useTranslation();
  const { colors } = tokens;
  const live = state === "live";
  return (
    <View style={{
      flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start",
      backgroundColor: live ? colors.status_live : colors.bg_subtle,
      borderRadius: tokens.radius.pill, paddingHorizontal: tokens.spacing.sm, paddingVertical: 2,
    }}>
      {live && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFFFFF" }} />}
      <AppText variant="caption" style={{ color: live ? "#FFFFFF" : colors.text_secondary }}>
        {t(`darshan.state.${state}`)}
      </AppText>
    </View>
  );
}
