import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import { Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ALERTS, STORAGE_KEYS } from "@/config";
import { templeForCity, useLocalized, useTemples } from "@/core/catalog";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Card, Chip, Notice, Screen, ScreenHeader, SectionTitle } from "@/core/ui";

const S = tokens.spacing;
const wrap = { flexDirection: "row", flexWrap: "wrap", gap: S.sm } as const;

interface AlertPrefs { enabled: boolean; follows: string[]; leadMinutes: number; quiet: boolean }
const DEFAULT: AlertPrefs = { enabled: true, follows: [], leadMinutes: ALERTS.defaultLeadMinutes, quiet: true };

/**
 * Preferences for alerts before aarti and live chants. Saved on this phone
 * only: sending the alerts is a later phase.
 */
export function AlertsScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { colors, accent } = useTheme();
  const { cityId } = usePrefs();
  const temples = useTemples();
  const nearest = templeForCity(cityId);
  const [prefs, setPrefs] = useState<AlertPrefs>(DEFAULT);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.alerts)
      .then((raw) => { if (raw) setPrefs({ ...DEFAULT, ...(JSON.parse(raw) as Partial<AlertPrefs>) }); })
      .catch(() => {});
  }, []);

  const update = (patch: Partial<AlertPrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    AsyncStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(next)).catch(() => {});
  };

  const toggleFollow = (id: string) => {
    if (prefs.follows.includes(id)) update({ follows: prefs.follows.filter((x) => x !== id) });
    else if (prefs.follows.length < ALERTS.maxFollowedTemples) update({ follows: [...prefs.follows, id] });
  };
  const track = { true: accent.accent_primary, false: colors.border_default };

  return (
    <Screen header={<ScreenHeader title={t("alerts.title")} />}>
      <Notice tone="info" text={t("alerts.notSent")} />

      <Card style={{ gap: S.sm }}>
        <SectionTitle
          title={t("alerts.enable")}
          right={<Switch value={prefs.enabled} onValueChange={(enabled) => update({ enabled })} trackColor={track} accessibilityLabel={t("alerts.enable")} />}
        />
      </Card>

      <Card style={{ gap: S.sm }}>
        <SectionTitle title={t("alerts.follow")} />
        <AppText variant="caption" tone="secondary">{t("alerts.followHint", { n: ALERTS.maxFollowedTemples })}</AppText>
        <AppText variant="caption" tone="accent">{t("alerts.nearest", { temple: loc(nearest.name) })}</AppText>
        <View style={wrap}>
          {temples.filter((x) => x.id !== nearest.id).map((x) => (
            <Chip key={x.id} label={loc(x.name)} selected={prefs.follows.includes(x.id)} onPress={() => toggleFollow(x.id)} />
          ))}
        </View>
      </Card>

      <Card style={{ gap: S.sm }}>
        <SectionTitle title={t("alerts.lead")} />
        <View style={wrap}>
          {ALERTS.leadMinuteOptions.map((n) => (
            <Chip key={n} label={t("alerts.minutes", { n })} selected={prefs.leadMinutes === n} onPress={() => update({ leadMinutes: n })} />
          ))}
        </View>
      </Card>

      <Card style={{ gap: S.sm }}>
        <SectionTitle
          title={t("alerts.quiet")}
          right={<Switch value={prefs.quiet} onValueChange={(quiet) => update({ quiet })} trackColor={track} accessibilityLabel={t("alerts.quiet")} />}
        />
        <AppText variant="caption" tone="secondary">{t("alerts.quietHint", { start: ALERTS.quietStartHour, end: ALERTS.quietEndHour })}</AppText>
      </Card>
    </Screen>
  );
}
