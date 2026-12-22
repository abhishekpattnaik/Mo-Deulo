import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { DarshanState } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/core/ui";

const C = tokens.colors;
const DOT = 6;

/** Status colours are fixed tokens: the LIVE badge is never lucky-tinted. */
export const DarshanBadge = React.memo(function DarshanBadge({ state }: { state: DarshanState }) {
  const { t } = useTranslation();
  const live = state === "live";
  return (
    <View style={{
      flexDirection: "row", alignItems: "center", gap: DOT, alignSelf: "flex-start",
      backgroundColor: live ? C.status_live : C.bg_subtle,
      borderRadius: tokens.radius.pill, paddingHorizontal: tokens.spacing.sm, paddingVertical: tokens.spacing.xxs,
    }}>
      {live && <View style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: C.on_dark }} />}
      <AppText variant="caption" tone={live ? "onDark" : "secondary"}>{t(`darshan.state.${state}`)}</AppText>
    </View>
  );
});
