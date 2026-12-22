import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { isFeatureEnabled, ROUTES } from "@/config";
import { useDateFormat } from "@/core/format";
import { AppText, Gradient, IconButton, LanguageSwitcher, Logo } from "@/core/ui";

const S = tokens.spacing;
const C = tokens.colors;
const LOGO_SIZE = 46;
const LOGO_PLATE = 58;
/** Extra space at the bottom so the temple card can overlap the hero. */
export const HERO_OVERLAP = S.xl;

/** Brand-gradient header. Fixed brand colours: this area is not lucky-tinted. */
export const Hero = React.memo(function Hero() {
  const { t } = useTranslation();
  const fmt = useDateFormat();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={{
      paddingTop: insets.top + S.md, paddingHorizontal: S.md, paddingBottom: S.lg + HERO_OVERLAP, gap: S.md,
      borderBottomLeftRadius: tokens.radius.hero, borderBottomRightRadius: tokens.radius.hero, overflow: "hidden",
    }}>
      <Gradient fill name="brand_hero" />
      <View style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
        <View style={{
          width: LOGO_PLATE, height: LOGO_PLATE, borderRadius: LOGO_PLATE / 2, backgroundColor: C.bg_canvas,
          alignItems: "center", justifyContent: "center",
        }}>
          <Logo size={LOGO_SIZE} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="title_lg" tone="onDark">{t("app.name")}</AppText>
          <AppText variant="caption" tone="onDarkMuted">{t("today.greeting")} · {fmt.full(new Date())}</AppText>
        </View>
        {isFeatureEnabled("settings") ? (
          <IconButton icon="settings-outline" label={t("tabs.settings")} onPress={() => router.navigate(ROUTES.settings)} />
        ) : null}
      </View>
      <LanguageSwitcher onDark />
    </View>
  );
});
