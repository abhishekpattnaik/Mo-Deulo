import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { useTheme } from "@/theme/ThemeProvider";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

export function ScreenHeader({ title, onBack, right }: { title: string; onBack?: () => void; right?: React.ReactNode }) {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.spacing.sm, paddingHorizontal: tokens.spacing.md, paddingVertical: tokens.spacing.sm }}>
      <PressableScale
        onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/")))}
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={8}
        style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg_subtle }}
      >
        <Ionicons name="chevron-back" size={20} color={colors.text_primary} />
      </PressableScale>
      <AppText variant="title_lg" style={{ flex: 1 }} numberOfLines={1}>{title}</AppText>
      {right}
    </View>
  );
}
