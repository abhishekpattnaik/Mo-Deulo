import { useRouter } from "expo-router";
import React from "react";
import { Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ALERTS, API, ROUTES } from "@/config";
import { templeById, useFollowedTemples, useLocalized, useTemples } from "@/core/catalog";
import { formatTime, useDateFormat } from "@/core/format";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Button, Card, Chip, MockBadge, Notice, Screen, ScreenHeader, SectionTitle } from "@/core/ui";
import { updateAlertPrefs as update, useAlertPrefs, useAlertSaveState, useAlertsAllowed, useUpcomingAlerts } from "./data/alerts";

const S = tokens.spacing;
const wrap = { flexDirection: "row", flexWrap: "wrap", gap: S.sm } as const;

/**
 * Choices for alerts before aarti and live chants. Saved on the phone and,
 * when a server is configured, sent to it, where the alerts are planned.
 */
export function AlertsScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { dateTime } = useDateFormat();
  const { colors, accent } = useTheme();
  const router = useRouter();
  useTemples(); // temple names may arrive after the screen opens
  const followed = useFollowedTemples();
  const prefs = useAlertPrefs();
  const upcoming = useUpcomingAlerts();
  const failed = useAlertSaveState() === "failed";
  const allowed = useAlertsAllowed();

  const track = { true: accent.accent_primary, false: colors.border_default };

  return (
    <Screen header={<ScreenHeader title={t("alerts.title")} />}>
      {failed
        ? <Notice tone="error" text={t("alerts.saveFailed")} />
        : <Notice tone="info" text={t(API.enabled ? "alerts.saved" : "alerts.notSent")} />}
      {API.enabled && prefs.enabled && !allowed ? <Notice tone="error" text={t("alerts.denied")} /> : null}

      <Card style={{ gap: S.sm }}>
        <SectionTitle
          title={t("alerts.enable")}
          right={<Switch value={prefs.enabled} onValueChange={(enabled) => update({ enabled })} trackColor={track} accessibilityLabel={t("alerts.enable")} />}
        />
      </Card>

      {API.enabled && prefs.enabled ? (
        <Card style={{ gap: S.sm }}>
          <SectionTitle title={t("alerts.upcoming")} right={upcoming.some((a) => a.is_mock) ? <MockBadge /> : undefined} />
          {upcoming.length === 0 ? <AppText tone="secondary">{t("alerts.upcomingEmpty")}</AppText> : null}
          {upcoming.map((a) => (
            <View key={a.id}>
              <AppText>{t("alerts.upcomingItem", { ritual: loc(a.title), temple: loc(templeById(a.temple_id)?.name ?? { en: a.temple_id }) })}</AppText>
              <AppText variant="caption" tone="secondary">{t("alerts.upcomingTimes", { alert: dateTime(a.send_at), start: formatTime(a.starts_at) })}</AppText>
            </View>
          ))}
          {upcoming.some((a) => a.is_mock) ? <AppText variant="caption" tone="secondary">{t("alerts.sampleTimes")}</AppText> : null}
        </Card>
      ) : null}

      <Card style={{ gap: S.sm }}>
        <SectionTitle title={t("alerts.follow")} />
        <AppText variant="caption" tone="secondary">{t("alerts.followHint")}</AppText>
        {followed.length === 0 ? (
          <AppText tone="secondary">{t("alerts.followNone")}</AppText>
        ) : (
          <View style={wrap}>
            {followed.map((id) => <Chip key={id} label={loc(templeById(id)?.name ?? { en: id })} selected onPress={() => router.navigate({ pathname: ROUTES.templePage, params: { templeId: id } })} />)}
          </View>
        )}
        <Button label={t("alerts.chooseTemples")} variant="secondary" onPress={() => router.navigate(ROUTES.temples)} />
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
