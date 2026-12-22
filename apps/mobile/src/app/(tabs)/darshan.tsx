import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { DarshanBadge } from "@/components/DarshanBadge";
import { DarshanPlayer } from "@/components/DarshanPlayer";
import { formatTime } from "@/components/formatTime";
import { MockBadge } from "@/components/MockBadge";
import { PressableScale } from "@/components/PressableScale";
import { useLocalized } from "@/components/useLocalized";
import { getDarshans } from "@/mocks/api";
import { DEFAULT_CITY_ID, temples } from "@/mocks/temples";
import { usePrefs } from "@/state/prefs";
import { useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;

export default function DarshanScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { colors, accent } = useTheme();
  const { cityId } = usePrefs();

  const cityTempleId = (temples.find((x) => x.city_id === (cityId ?? DEFAULT_CITY_ID)) ?? temples[0]).id;
  const [templeId, setTempleId] = useState(cityTempleId);
  useEffect(() => setTempleId(cityTempleId), [cityTempleId]); // follow the city when it changes

  const list = useMemo(() => getDarshans(templeId), [templeId]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = list.find((d) => d.id === selectedId) ?? list.find((d) => d.state === "live") ?? list[0];

  // Mock reminders: local only. Real, deduplicated FCM reminders arrive in Phase 4.
  const [reminders, setReminders] = useState<Record<string, boolean>>({});
  const reminded = selected ? !!reminders[selected.id] : false;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScrollView contentContainerStyle={{ padding: S.md, gap: S.md, paddingBottom: S.xl }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <AppText variant="title_lg">{t("darshan.title")}</AppText>
          <MockBadge />
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
          {temples.map((x) => (
            <Chip
              key={x.id}
              label={loc(x.name)}
              selected={x.id === templeId}
              onPress={() => { setTempleId(x.id); setSelectedId(null); }}
            />
          ))}
        </View>

        {!selected ? (
          <AppText tone="secondary">{t("darshan.noDarshan")}</AppText>
        ) : (
          <>
            <DarshanPlayer darshan={selected} />

            {selected.state === "upcoming" && (
              <PressableScale
                onPress={() => setReminders((r) => ({ ...r, [selected.id]: !r[selected.id] }))}
                accessibilityRole="button"
                accessibilityState={{ selected: reminded }}
                style={{
                  minHeight: 48, borderRadius: tokens.radius.button, borderWidth: 1,
                  flexDirection: "row", alignItems: "center", justifyContent: "center", gap: S.sm,
                  backgroundColor: reminded ? accent.accent_soft_bg : accent.accent_primary,
                  borderColor: reminded ? accent.accent_border : accent.accent_primary,
                }}
              >
                <Ionicons
                  name={reminded ? "notifications" : "notifications-outline"}
                  size={18}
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

        <AppText variant="title_md">{t("darshan.schedule")}</AppText>
        <View style={{ gap: S.sm }}>
          {list.map((d) => {
            const active = d.id === selected?.id;
            return (
              <PressableScale
                key={d.id}
                onPress={() => setSelectedId(d.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Card tinted={active} style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
                  <View style={{ flex: 1, gap: S.xs }}>
                    <AppText variant="title_md">{loc(d.title)}</AppText>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
                      <DarshanBadge state={d.state} />
                      {!!d.scheduled_at && d.state !== "live" && (
                        <AppText variant="caption" tone="secondary">{formatTime(d.scheduled_at)}</AppText>
                      )}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.text_muted} />
                </Card>
              </PressableScale>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
