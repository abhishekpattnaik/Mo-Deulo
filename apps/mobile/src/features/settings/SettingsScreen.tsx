import React from "react";
import { Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens, WEEKDAYS } from "@modeula/ui-tokens";
import { cities, useLocalized } from "@/core/catalog";
import { useDateFormat } from "@/core/format";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Card, Chip, LanguageSwitcher, MockBadge, Screen, SectionTitle } from "@/core/ui";

const S = tokens.spacing;
const row = { flexDirection: "row", flexWrap: "wrap", gap: S.sm } as const;

export function SettingsScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { weekdays } = useDateFormat();
  const { colors, accent } = useTheme();
  const { cityId, setCity, luckyEnabled, setLuckyEnabled, previewWeekday, setPreviewWeekday } = usePrefs();

  return (
    <Screen>
      <AppText variant="title_lg">{t("tabs.settings")}</AppText>

      <Card style={{ gap: S.sm }}>
        <SectionTitle title={t("settings.language")} />
        <LanguageSwitcher />
      </Card>

      <Card style={{ gap: S.sm }}>
        <SectionTitle title={t("settings.city")} />
        <View style={row}>
          {cities.map((c) => (
            <Chip key={c.id} label={loc(c.name)} selected={cityId === c.id} onPress={() => setCity(cityId === c.id ? null : c.id)} />
          ))}
        </View>
      </Card>

      <Card variant="tinted" style={{ gap: S.sm }}>
        <SectionTitle
          title={t("settings.luckyColour")}
          right={
            <Switch
              value={luckyEnabled}
              onValueChange={setLuckyEnabled}
              trackColor={{ true: accent.accent_primary, false: colors.border_default }}
              accessibilityLabel={t("settings.luckyColour")}
            />
          }
        />
        <AppText tone="secondary">{t("settings.luckyColourHint")}</AppText>
      </Card>

      {luckyEnabled && (
        <Card style={{ gap: S.sm }}>
          <MockBadge />
          <SectionTitle title={t("settings.previewDay")} />
          <View style={row}>
            <Chip label={t("settings.today")} selected={previewWeekday === null} onPress={() => setPreviewWeekday(null)} />
            {WEEKDAYS.map((d, i) => (
              <Chip key={d} label={weekdays[i]} selected={previewWeekday === d} onPress={() => setPreviewWeekday(d)} />
            ))}
          </View>
        </Card>
      )}
    </Screen>
  );
}
