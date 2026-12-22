import React, { useEffect } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "./AppText";

const C = tokens.colors;
const S = tokens.spacing;
const DOT = 6;
const PULSE_MS = 900;
const DIM = 0.35;

/** The red "LIVE" mark, with a dot that breathes. Fixed status red, never the lucky accent. */
export const LivePill = React.memo(function LivePill({ small }: { small?: boolean }) {
  const { t } = useTranslation();
  const beat = useSharedValue(1);
  useEffect(() => { beat.value = withRepeat(withTiming(DIM, { duration: PULSE_MS }), -1, true); }, [beat]);
  const dot = useAnimatedStyle(() => ({ opacity: beat.value }));
  return (
    <View style={{
      flexDirection: "row", alignItems: "center", gap: S.xs, alignSelf: "flex-start", backgroundColor: C.status_live,
      borderRadius: tokens.radius.pill, paddingHorizontal: small ? S.xs + S.xxs : S.sm, paddingVertical: S.xxs,
      borderWidth: small ? 1.5 : 0, borderColor: C.bg_canvas,
    }}>
      <Animated.View style={[{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: C.on_dark }, dot]} />
      <AppText variant="caption" tone="onDark" style={small ? { fontSize: 9, lineHeight: 12 } : undefined}>{t("common.live")}</AppText>
    </View>
  );
});
