import React from "react";
import { ScrollView, Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens, WEEKDAYS } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MockBadge } from "@/components/MockBadge";
import { useLocalized } from "@/components/useLocalized";
import { cities } from "@/mocks/temples";
import { usePrefs } from "@/state/prefs";
import { useTheme } from "@/theme/ThemeProvider";

const row = { flexDirection: "row", flexWrap: "wrap", gap: tokens.spacing.sm } as const;

export default function Settings() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { colors, accent } = useTheme();
  const { cityId, setCity, luckyEnabled, setLuckyEnabled, previewWeekday, setPreviewWeekday } = usePrefs();
  const weekdayNames = t("weekdays", { returnObjects: true }) as string[];

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScrollView contentContainerStyle={{ padding: tokens.spacing.md, gap: tokens.spacing.md }}>
        <AppText variant="title_lg">{t("tabs.settings")}</AppText>

        <Card style={{ gap: tokens.spacing.sm }}>
          <AppText variant="title_md">{t("settings.language")}</AppText>
          <LanguageSwitcher />
        </Card>

        <Card style={{ gap: tokens.spacing.sm }}>
          <AppText variant="title_md">{t("settings.city")}</AppText>
          <View style={row}>
            {cities.map((c) => (
              <Chip key={c.id} label={loc(c.name)} selected={cityId === c.id} onPress={() => setCity(cityId === c.id ? null : c.id)} />
            ))}
          </View>
        </Card>

        <Card style={{ gap: tokens.spacing.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: tokens.spacing.sm }}>
            <AppText variant="title_md" style={{ flex: 1 }}>{t("settings.luckyColour")}</AppText>
            <Switch
              value={luckyEnabled}
              onValueChange={setLuckyEnabled}
              trackColor={{ true: accent.accent_primary, false: colors.border_default }}
              accessibilityLabel={t("settings.luckyColour")}
            />
          </View>
          <AppText tone="secondary">{t("settings.luckyColourHint")}</AppText>
        </Card>

        {luckyEnabled && (
          <Card style={{ gap: tokens.spacing.sm }}>
            <MockBadge />
            <AppText variant="title_md">{t("settings.previewDay")}</AppText>
            <View style={row}>
              <Chip label={t("settings.today")} selected={previewWeekday === null} onPress={() => setPreviewWeekday(null)} />
              {WEEKDAYS.map((d, i) => (
                <Chip key={d} label={weekdayNames[i]} selected={previewWeekday === d} onPress={() => setPreviewWeekday(d)} />
              ))}
            </View>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
