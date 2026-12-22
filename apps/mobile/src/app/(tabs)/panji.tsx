import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FlatList, ScrollView, useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { useTranslation } from "react-i18next";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import type { PanjiEntry } from "@modeula/shared-types";
import { resolveLuckyTheme, tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { Card } from "@/components/Card";
import { MockBadge } from "@/components/MockBadge";
import { PanjiFacts } from "@/components/PanjiFacts";
import { PressableScale } from "@/components/PressableScale";
import { useLocalized } from "@/components/useLocalized";
import { getPanjiRange } from "@/mocks/api";
import { parseIsoDate } from "@/mocks/panji";
import { cities, DEFAULT_CITY_ID } from "@/mocks/temples";
import { usePrefs } from "@/state/prefs";
import { useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;
const CELL_W = 56;
const CELL_GAP = S.sm;
const SWIPE_DISTANCE = 60;
const SWIPE_VELOCITY = 600;

function DayCell({ entry, selected, onPress }: { entry: PanjiEntry; selected: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors, accent } = useTheme();
  const date = parseIsoDate(entry.date);
  const short = t("weekdaysShort", { returnObjects: true }) as string[];
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{
        width: CELL_W, height: 68, borderRadius: tokens.radius.button, borderWidth: 1,
        alignItems: "center", justifyContent: "center", gap: 2,
        backgroundColor: selected ? accent.accent_primary : colors.bg_surface,
        borderColor: selected ? accent.accent_primary : colors.border_default,
      }}
    >
      <AppText variant="caption" tone={selected ? "onAccent" : "muted"}>{short[date.getDay()]}</AppText>
      <AppText variant="title_md" tone={selected ? "onAccent" : "primary"}>{date.getDate()}</AppText>
      <View style={{
        width: 5, height: 5, borderRadius: 3,
        backgroundColor: entry.festivals.length === 0 ? "transparent"
          : selected ? accent.on_accent_text : accent.accent_primary,
      }} />
    </PressableScale>
  );
}

export default function Panji() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { width } = useWindowDimensions();
  const { colors, accent } = useTheme();
  const { cityId, rashi } = usePrefs();

  const effectiveCityId = cityId ?? DEFAULT_CITY_ID;
  const entries = useMemo(() => getPanjiRange(effectiveCityId), [effectiveCityId]);
  const city = cities.find((c) => c.id === effectiveCityId);

  // Selection is kept by index, so changing city or language keeps the same day selected.
  const [index, setIndex] = useState(0);
  const entry = entries[Math.min(index, entries.length - 1)];
  const date = parseIsoDate(entry.date);

  const weekdays = t("weekdays", { returnObjects: true }) as string[];
  const months = t("months", { returnObjects: true }) as string[];
  const fullDate = (d: Date) => `${weekdays[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;

  // Lucky colour for the selected day: shown as a data swatch, it does not re-theme the app.
  const lucky = resolveLuckyTheme({
    date,
    hasCityOrRashi: cityId !== null || rashi !== null,
    panjiLuckyColour: entry.lucky_colour,
  });

  const stripRef = useRef<FlatList<PanjiEntry>>(null);
  useEffect(() => {
    // Centre the selected day; computed by hand so the first/last days clamp to the edges.
    const offset = S.md + index * (CELL_W + CELL_GAP) - (width - CELL_W) / 2;
    stripRef.current?.scrollToOffset({ offset: Math.max(0, offset), animated: true });
  }, [index, width]);

  // Swipe between days: transform + opacity only, driven on the UI thread.
  const tx = useSharedValue(0);
  const canPrev = index > 0;
  const canNext = index < entries.length - 1;

  // Direction the next day should slide in from; consumed once the new day has rendered.
  const enterDir = useRef<1 | -1 | null>(null);

  const commitStep = useCallback((dir: 1 | -1) => {
    enterDir.current = dir;
    setIndex((i) => Math.max(0, Math.min(entries.length - 1, i + dir)));
  }, [entries.length]);

  useLayoutEffect(() => {
    if (enterDir.current === null) return;
    tx.value = enterDir.current * width * 0.35;
    tx.value = withSpring(0, { damping: 22, stiffness: 260 });
    enterDir.current = null;
  }, [index, tx, width]);

  /** Slide the current day out; the new day slides in after the state swap. */
  const animateStep = useCallback((dir: 1 | -1) => {
    tx.value = withTiming(-dir * width * 0.35, { duration: 120 }, (finished) => {
      "worklet";
      if (finished) scheduleOnRN(commitStep, dir);
    });
  }, [commitStep, tx, width]);

  const pan = usePanGesture({
    activeOffsetX: [-15, 15],
    failOffsetY: [-12, 12], // let the vertical ScrollView win for vertical drags
    onUpdate: (e) => {
      "worklet";
      const blocked = (e.translationX > 0 && !canPrev) || (e.translationX < 0 && !canNext);
      tx.value = blocked ? e.translationX * 0.2 : e.translationX; // rubber-band at the ends
    },
    onDeactivate: (e) => {
      "worklet";
      const far = Math.abs(e.translationX) > SWIPE_DISTANCE || Math.abs(e.velocityX) > SWIPE_VELOCITY;
      const dir = e.translationX < 0 ? 1 : -1;
      const allowed = dir === 1 ? canNext : canPrev;
      if (far && allowed) scheduleOnRN(animateStep, dir);
      else tx.value = withSpring(0, { damping: 22, stiffness: 260 });
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }],
    opacity: 1 - Math.min(Math.abs(tx.value) / (width * 0.6), 0.6),
  }));

  const upcoming = useMemo(
    () => entries.map((e, i) => ({ e, i })).filter(({ e }) => e.festivals.length > 0),
    [entries],
  );

  const navButton = (dir: 1 | -1, enabled: boolean) => (
    <PressableScale
      onPress={() => animateStep(dir)}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={t(dir === 1 ? "panji.nextDay" : "panji.previousDay")}
      hitSlop={8}
      style={{
        width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center",
        backgroundColor: colors.bg_subtle, opacity: enabled ? 1 : 0.35,
      }}
    >
      <Ionicons name={dir === 1 ? "chevron-forward" : "chevron-back"} size={18} color={colors.text_secondary} />
    </PressableScale>
  );

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScrollView contentContainerStyle={{ paddingVertical: S.md, gap: S.md, paddingBottom: S.xl }}>
        <View style={{ paddingHorizontal: S.md, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flex: 1 }}>
            <AppText variant="title_lg">{t("panji.title")}</AppText>
            {city && <AppText variant="caption" tone="muted">{loc(city.name)}</AppText>}
          </View>
          <MockBadge />
        </View>

        <FlatList
          ref={stripRef}
          data={entries}
          horizontal
          keyExtractor={(e) => e.date}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: S.md, gap: CELL_GAP }}
          renderItem={({ item, index: i }) => (
            <DayCell entry={item} selected={i === index} onPress={() => setIndex(i)} />
          )}
        />

        <GestureDetector gesture={pan}>
          <Animated.View style={[{ paddingHorizontal: S.md }, cardStyle]}>
            <Card style={{ gap: S.sm }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
                {navButton(-1, canPrev)}
                <View style={{ flex: 1, alignItems: "center" }}>
                  <AppText variant="title_md" style={{ textAlign: "center" }}>{fullDate(date)}</AppText>
                  {index === 0 && <AppText variant="caption" tone="accent">{t("panji.today")}</AppText>}
                </View>
                {navButton(1, canNext)}
              </View>

              <PanjiFacts panji={entry} />

              <View style={{
                flexDirection: "row", alignItems: "center", gap: S.sm,
                borderTopWidth: 1, borderTopColor: colors.border_default, paddingTop: S.sm,
              }}>
                <View style={{
                  width: 28, height: 28, borderRadius: 14, backgroundColor: lucky.theme.accent_primary,
                  borderWidth: 2, borderColor: lucky.theme.accent_border,
                }} />
                <View style={{ flex: 1 }}>
                  <AppText variant="caption" tone="muted">{t("panji.luckyColour")}</AppText>
                  <AppText>{t(`lucky.${lucky.key}`)}</AppText>
                </View>
              </View>

              <View style={{ borderTopWidth: 1, borderTopColor: colors.border_default, paddingTop: S.sm, gap: S.xs }}>
                <AppText variant="caption" tone="muted">{t("today.festivals")}</AppText>
                {entry.festivals.length === 0
                  ? <AppText tone="secondary">{t("today.noFestival")}</AppText>
                  : entry.festivals.map((f) => <AppText key={f.id}>{loc(f.name)}</AppText>)}
              </View>
            </Card>
            <AppText variant="caption" tone="muted" style={{ textAlign: "center", marginTop: S.sm }}>
              {t("panji.swipeHint")}
            </AppText>
          </Animated.View>
        </GestureDetector>

        <View style={{ paddingHorizontal: S.md, gap: S.sm }}>
          <AppText variant="title_md">{t("panji.upcomingFestivals")}</AppText>
          {upcoming.length === 0 && <AppText tone="secondary">{t("panji.noUpcoming")}</AppText>}
          {upcoming.map(({ e, i }) => {
            const d = parseIsoDate(e.date);
            return (
              <PressableScale key={e.date} onPress={() => setIndex(i)} accessibilityRole="button">
                <Card style={{ flexDirection: "row", alignItems: "center", gap: S.md, paddingVertical: S.sm + 4 }}>
                  <View style={{
                    width: 44, height: 44, borderRadius: tokens.radius.button, alignItems: "center", justifyContent: "center",
                    backgroundColor: accent.accent_soft_bg, borderWidth: 1, borderColor: accent.accent_border,
                  }}>
                    <AppText variant="title_md" tone="accent">{d.getDate()}</AppText>
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText>{e.festivals.map((f) => loc(f.name)).join(", ")}</AppText>
                    <AppText variant="caption" tone="muted">{fullDate(d)}</AppText>
                  </View>
                </Card>
              </PressableScale>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
