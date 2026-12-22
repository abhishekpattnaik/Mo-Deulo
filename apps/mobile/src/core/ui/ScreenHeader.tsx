import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

const BUTTON_SIZE = 40;
const ICON_SIZE = 20;
const HIT_SLOP = 8;

export function ScreenHeader({ title, onBack, right }: { title: string; onBack?: () => void; right?: React.ReactNode }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.spacing.sm, paddingHorizontal: tokens.spacing.md, paddingVertical: tokens.spacing.sm }}>
      <PressableScale
        onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace(ROUTES.today)))}
        accessibilityRole="button"
        accessibilityLabel={t("common.back")}
        hitSlop={HIT_SLOP}
        style={{
          width: BUTTON_SIZE, height: BUTTON_SIZE, borderRadius: BUTTON_SIZE / 2, alignItems: "center", justifyContent: "center",
          backgroundColor: colors.bg_surface, borderWidth: 1, borderColor: colors.border_default,
        }}
      >
        <Ionicons name="chevron-back" size={ICON_SIZE} color={colors.text_primary} />
      </PressableScale>
      <AppText variant="title_lg" style={{ flex: 1 }} numberOfLines={1}>{title}</AppText>
      {right}
    </View>
  );
}
