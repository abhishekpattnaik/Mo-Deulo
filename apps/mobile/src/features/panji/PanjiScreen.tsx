import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { useTranslation } from "react-i18next";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { resolveLuckyTheme, tokens } from "@modeula/ui-tokens";
import { CALCULATED_PANJI_PREFIX, DEFAULTS, MOTION, PANJI } from "@/config";
import { cityById, useCities, useLocalized } from "@/core/catalog";
import { parseIsoDate, useDateFormat } from "@/core/format";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { shareCard } from "@/core/share";
import { AppText, Card, IconButton, IconTile, MockBadge, PressableScale, Screen, ScreenHeader, SectionTitle } from "@/core/ui";
import { DayStrip } from "./components/DayStrip";
import { PanjiFacts, PanjiFestivals } from "./components/PanjiFacts";
import { getPanjiRange, usePanjiData } from "./data/api";

const S = tokens.spacing;
const NAV_SIZE = 36;
const SWATCH = 28;
const DATE_TILE = 44;
const FADE_SPAN = 0.6;
const MIN_OPACITY = 0.4;
const PLACE_TILE = 28;

export function PanjiScreen({ embedded }: { embedded?: boolean }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { width } = useWindowDimensions();
  const fmt = useDateFormat();
  const { colors, accent } = useTheme();
  const { cityId, rashi } = usePrefs();

  const effectiveCityId = cityId ?? DEFAULTS.cityId;
  const data = usePanjiData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const entries = useMemo(() => getPanjiRange(effectiveCityId), [effectiveCityId, data]);
  useCities();
  const city = cityById(effectiveCityId);

  // Selection is kept by index, so changing city or language keeps the same day selected.
  const [index, setIndex] = useState(0);
  const last = entries.length - 1;
  const entry = entries[Math.min(index, last)];
  const date = parseIsoDate(entry.date);

  // Lucky colour for the selected day: a data swatch; it does not re-theme the app.
  const lucky = resolveLuckyTheme({
    date,
    hasCityOrRashi: cityId !== null || rashi !== null,
    panjiLuckyColour: entry.lucky_colour,
  });

  // Swipe between days: transform and opacity only, driven on the UI thread.
  const tx = useSharedValue(0);
  const slide = width * PANJI.slideFraction;
  const canPrev = index > 0;
  const canNext = index < last;
  // Direction the next day should slide in from; consumed once the new day has rendered.
  const enterDir = useRef<1 | -1 | null>(null);

  const commitStep = useCallback((dir: 1 | -1) => {
    enterDir.current = dir;
    setIndex((i) => Math.max(0, Math.min(last, i + dir)));
  }, [last]);

  useLayoutEffect(() => {
    if (enterDir.current === null) return;
    tx.value = enterDir.current * slide;
    tx.value = withSpring(0, MOTION.spring);
    enterDir.current = null;
  }, [index, tx, slide]);

  /** Slide the current day out; the new day slides in after the state swap. */
  const animateStep = useCallback((dir: 1 | -1) => {
    tx.value = withTiming(-dir * slide, { duration: PANJI.slideOutMs }, (finished) => {
      "worklet";
      if (finished) scheduleOnRN(commitStep, dir);
    });
  }, [commitStep, tx, slide]);

  const pan = usePanGesture({
    activeOffsetX: [-PANJI.swipeActivateX, PANJI.swipeActivateX],
    failOffsetY: [-PANJI.swipeFailY, PANJI.swipeFailY], // let vertical scrolling win
    onUpdate: (e) => {
      "worklet";
      const blocked = (e.translationX > 0 && !canPrev) || (e.translationX < 0 && !canNext);
      tx.value = blocked ? e.translationX * PANJI.edgeResistance : e.translationX;
    },
    onDeactivate: (e) => {
      "worklet";
      const far = Math.abs(e.translationX) > PANJI.swipeDistance || Math.abs(e.velocityX) > PANJI.swipeVelocity;
      const dir = e.translationX < 0 ? 1 : -1;
      const allowed = dir === 1 ? canNext : canPrev;
      if (far && allowed) scheduleOnRN(animateStep, dir);
      else tx.value = withSpring(0, MOTION.spring);
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }],
    opacity: 1 - Math.min(Math.abs(tx.value) / (width * FADE_SPAN), 1 - MIN_OPACITY),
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
      hitSlop={S.sm}
      style={{
        width: NAV_SIZE, height: NAV_SIZE, borderRadius: NAV_SIZE / 2, alignItems: "center", justifyContent: "center",
        backgroundColor: colors.bg_subtle, opacity: enabled ? 1 : MIN_OPACITY,
      }}
    >
      <Ionicons name={dir === 1 ? "chevron-forward" : "chevron-back"} size={NAV_SIZE / 2} color={colors.text_secondary} />
    </PressableScale>
  );

  return (
    <Screen bleed edges={embedded ? [] : undefined} header={embedded ? undefined : <ScreenHeader title={t("panji.title")} right={entry.mock?.is_mock ? <MockBadge /> : undefined} />}>
      {/* Inside the Astrology tab the pills already name the page, so only the city is shown. */}
      <View style={{ paddingHorizontal: S.md, paddingTop: embedded ? S.xs : 0, flexDirection: "row", alignItems: "center", gap: S.sm }}>
        <IconTile icon="calendar" gradient="feature_panji" size={PLACE_TILE} />
        <AppText variant="label" tone="secondary" style={{ flex: 1 }}>{city ? loc(city.name) : t("panji.title")}</AppText>
        {embedded && entry.mock?.is_mock ? <MockBadge /> : null}
      </View>

      <DayStrip entries={entries} index={index} onSelect={setIndex} />

      <GestureDetector gesture={pan}>
        <Animated.View style={[{ paddingHorizontal: S.md }, cardStyle]}>
          <Card variant="warm" style={{ gap: S.sm }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
              {navButton(-1, canPrev)}
              <View style={{ flex: 1, alignItems: "center" }}>
                <AppText variant="title_md" style={{ textAlign: "center" }}>{fmt.full(date)}</AppText>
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
                width: SWATCH, height: SWATCH, borderRadius: SWATCH / 2, backgroundColor: lucky.theme.accent_primary,
                borderWidth: 2, borderColor: lucky.theme.accent_border,
              }} />
              <View style={{ flex: 1 }}>
                <AppText variant="caption" tone="muted">{t("panji.luckyColour")}</AppText>
                <AppText>{t(`lucky.${lucky.key}`)}</AppText>
              </View>
              <IconButton
                icon="share-social-outline"
                label={t("common.share")}
                onPress={() => void shareCard(`${t("panji.shareTitle")} · ${fmt.full(date)}`, [
                  `${t("panji.tithi")}: ${loc(entry.tithi)} (${loc(entry.paksha)})`,
                  `${t("panji.nakshatra")}: ${loc(entry.nakshatra)}`,
                  `${t("panji.luckyColour")}: ${t(`lucky.${lucky.key}`)}`,
                  ...entry.festivals.map((f) => loc(f.name)),
                ])}
              />
            </View>

            <PanjiFestivals panji={entry} />
          </Card>
          <AppText variant="caption" tone="muted" style={{ textAlign: "center", marginTop: S.sm }}>
            {t("panji.swipeHint")}
          </AppText>
          {entry.source_id.startsWith(CALCULATED_PANJI_PREFIX) && (
            <AppText variant="caption" tone="muted" style={{ textAlign: "center", marginTop: S.xs }}>
              {t("panji.calculatedNote")}
            </AppText>
          )}
        </Animated.View>
      </GestureDetector>

      <View style={{ paddingHorizontal: S.md, gap: S.sm }}>
        <SectionTitle title={t("panji.upcomingFestivals")} />
        {upcoming.length === 0 && <AppText tone="secondary">{t("panji.noUpcoming")}</AppText>}
        {upcoming.map(({ e, i }) => {
          const d = parseIsoDate(e.date);
          return (
            <PressableScale key={e.date} onPress={() => setIndex(i)} accessibilityRole="button">
              <Card style={{ flexDirection: "row", alignItems: "center", gap: S.md, paddingVertical: S.sm + S.xs }}>
                <View style={{
                  width: DATE_TILE, height: DATE_TILE, borderRadius: tokens.radius.button, alignItems: "center", justifyContent: "center",
                  backgroundColor: accent.accent_soft_bg, borderWidth: 1, borderColor: accent.accent_border,
                }}>
                  <AppText variant="title_md" tone="accent">{d.getDate()}</AppText>
                </View>
                <View style={{ flex: 1 }}>
                  <AppText>{e.festivals.map((f) => loc(f.name)).join(", ")}</AppText>
                  <AppText variant="caption" tone="muted">{fmt.full(d)}</AppText>
                </View>
              </Card>
            </PressableScale>
          );
        })}
      </View>
    </Screen>
  );
}
