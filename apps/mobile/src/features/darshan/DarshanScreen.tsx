import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { Darshan } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { setFollowing, templeById, TempleSwitcher, useIsFollowing, useLocalized, useTempleSelection } from "@/core/catalog";
import { formatTime } from "@/core/format";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Button, Card, Gradient, IconTile, MockBadge, PressableScale, Screen, SectionTitle } from "@/core/ui";
import { DarshanBadge } from "./components/DarshanBadge";
import { DarshanPlayer } from "./components/DarshanPlayer";
import { getDarshans, useDarshanData } from "./data/api";

const S = tokens.spacing;
const LOCK_ICON = 32;
const REMIND_HEIGHT = 48;
const ICON = 18;
const R = tokens.radius.button;

const ScheduleRow = React.memo(function ScheduleRow({ darshan, active, onSelect }: { darshan: Darshan; active: boolean; onSelect: (id: string) => void }) {
  const loc = useLocalized();
  const { colors } = useTheme();
  return (
    <PressableScale onPress={() => onSelect(darshan.id)} accessibilityRole="button" accessibilityState={{ selected: active }}>
      <Card variant={active ? "tinted" : "plain"} style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
        <View style={{ flex: 1, gap: S.xs }}>
          <AppText variant="title_md">{loc(darshan.title)}</AppText>
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
            <DarshanBadge state={darshan.state} />
            {!!darshan.scheduled_at && darshan.state !== "live" && (
              <AppText variant="caption" tone="secondary">{formatTime(darshan.scheduled_at)}</AppText>
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={ICON} color={colors.text_muted} />
      </Card>
    </PressableScale>
  );
});

/** `openTemple` names a temple to show: set when Darshan is opened from a feed post or an alert. */
export function DarshanScreen({ openTemple, openedAt }: { openTemple?: string; openedAt?: string }) {
  const { t } = useTranslation();
  const { accent } = useTheme();
  const [templeId, setTempleId] = useTempleSelection();

  const following = useIsFollowing(templeId);
  const data = useDarshanData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => getDarshans(templeId), [templeId, data]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = list.find((d) => d.id === selectedId) ?? list.find((d) => d.state === "live") ?? list[0];

  // Sample reminders: local only. Real, deduplicated push reminders arrive in Phase 4.
  const [reminders, setReminders] = useState<Record<string, boolean>>({});
  const reminded = selected ? !!reminders[selected.id] : false;

  const changeTemple = useCallback((id: string) => { setTempleId(id); setSelectedId(null); }, [setTempleId]);
  // `openedAt` differs on every opening, so asking for the same temple a second time still switches to it.
  useEffect(() => { if (openTemple && templeById(openTemple)) changeTemple(openTemple); }, [openTemple, openedAt, changeTemple]);

  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
        <IconTile icon="videocam" gradient="feature_darshan" />
        <AppText variant="title_lg" style={{ flex: 1 }}>{t("darshan.title")}</AppText>
        <MockBadge />
      </View>

      <TempleSwitcher templeId={templeId} onChange={changeTemple} />

      {!following ? (
        // Live darshan is for the temple's followers. The schedule below stays visible.
        <Card variant="warm" style={{ gap: S.sm, alignItems: "center" }}>
          <Ionicons name="lock-closed" size={LOCK_ICON} color={accent.accent_primary} />
          <AppText style={{ textAlign: "center" }}>{t("darshan.followToUnlock")}</AppText>
          <Button label={t("darshan.follow")} onPress={() => void setFollowing(templeId, true)} />
        </Card>
      ) : !selected ? (
        <AppText tone="secondary">{t("darshan.noDarshan")}</AppText>
      ) : (
        <>
          <DarshanPlayer darshan={selected} />

          {selected.state === "upcoming" && (
            <PressableScale
              onPress={() => setReminders((r) => ({ ...r, [selected.id]: !r[selected.id] }))}
              accessibilityRole="button"
              accessibilityState={{ selected: reminded }}
              style={[
                {
                  minHeight: REMIND_HEIGHT, borderRadius: R, borderWidth: reminded ? 1 : 0,
                  flexDirection: "row", alignItems: "center", justifyContent: "center", gap: S.sm,
                  backgroundColor: reminded ? accent.accent_soft_bg : accent.accent_primary,
                  borderColor: accent.accent_border,
                },
                !reminded && shadow("card"),
              ]}
            >
              {!reminded && <Gradient fill name="sheen" direction="vertical" style={{ borderRadius: R }} />}
              <Ionicons
                name={reminded ? "notifications" : "notifications-outline"}
                size={ICON}
                color={reminded ? accent.accent_primary : accent.on_accent_text}
              />
              <AppText variant="title_md" tone={reminded ? "accent" : "onAccent"}>
                {t(reminded ? "darshan.reminderSet" : "darshan.remindMe")}
              </AppText>
            </PressableScale>
          )}

          <AppText variant="caption" tone="muted">{t("darshan.youtubeNote")}</AppText>
        </>
      )}

      <SectionTitle title={t("darshan.schedule")} />
      <View style={{ gap: S.sm }}>
        {list.map((d) => <ScheduleRow key={d.id} darshan={d} active={d.id === selected?.id} onSelect={setSelectedId} />)}
      </View>
    </Screen>
  );
}
