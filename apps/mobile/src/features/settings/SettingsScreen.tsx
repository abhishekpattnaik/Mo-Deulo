import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import React from "react";
import { Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens, WEEKDAYS } from "@modeula/ui-tokens";
import { useCities, useLocalized } from "@/core/catalog";
import { connection, useStore, type ConnectionState } from "@/core/data";
import { useDateFormat } from "@/core/format";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import type { FeatureModule } from "@/core/feature";
import { AppText, Card, Chip, IconTile, LanguageSwitcher, MockBadge, PressableScale, Screen, ScreenHeader, SectionTitle, StatusPill, type StatusTone } from "@/core/ui";

const S = tokens.spacing;
const row = { flexDirection: "row", flexWrap: "wrap", gap: S.sm } as const;

const CONNECTION: Record<ConnectionState, { key: string; tone: StatusTone }> = {
  sample: { key: "settings.serverSample", tone: "warning" },
  connecting: { key: "settings.serverConnecting", tone: "neutral" },
  online: { key: "settings.serverOnline", tone: "success" },
  offline: { key: "settings.serverOffline", tone: "error" },
};

type SettingsLink = NonNullable<FeatureModule["settingsLink"]>;

/** `links` are rows contributed by other features; Settings does not know which features they are. */
export function SettingsScreen({ links = [] }: { links?: SettingsLink[] }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { weekdays } = useDateFormat();
  const cities = useCities();
  const status = CONNECTION[useStore(connection)];
  const router = useRouter();
  const { colors, accent } = useTheme();
  const { cityId, setCity, luckyEnabled, setLuckyEnabled, previewWeekday, setPreviewWeekday } = usePrefs();

  return (
    <Screen header={<ScreenHeader title={t("tabs.settings")} />}>

      {links.map((link) => (
        <PressableScale key={link.route} onPress={() => router.navigate(link.route as Href)} accessibilityRole="button">
          <Card style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
            <IconTile icon={link.icon} gradient="feature_profile" />
            <AppText variant="title_md" style={{ flex: 1 }}>{t(link.labelKey)}</AppText>
            <Ionicons name="chevron-forward" size={S.md + S.xs} color={colors.text_muted} />
          </Card>
        </PressableScale>
      ))}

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

      <Card style={{ gap: S.sm }}>
        <SectionTitle title={t("settings.server")} />
        <StatusPill label={t(status.key)} tone={status.tone} />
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
