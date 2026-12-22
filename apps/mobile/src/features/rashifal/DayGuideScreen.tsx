import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import type { DayGuide, GuideQuality } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { API, ASTRO, DEFAULTS, MOTION } from "@/config";
import { cityById, useLocalized } from "@/core/catalog";
import { birthDetails } from "@/core/contracts";
import { useStore } from "@/core/data";
import { formatTime, useDateFormat } from "@/core/format";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { shadow } from "@/core/theme/shadow";
import { AccentCard, AppText, Button, Card, FadeIn, Gradient, Mandala, Notice, SectionTitle, Skeleton, StatusPill, useBottomSpace, type StatusTone } from "@/core/ui";
import { fetchDayGuide } from "./data/guide";

const S = tokens.spacing;
const C = tokens.colors;
const BAR_HEIGHT = 14;
const DOT = 10;
const ICON = 18;
const PULSE_MS = 900;
const MINUTE_MS = 60_000;
const WATERMARK = 200;

const TONE: Record<GuideQuality, StatusTone> = { good: "success", mixed: "warning", avoid: "error" };
const FILL: Record<GuideQuality, string> = { good: C.status_success, mixed: C.status_warning, avoid: C.status_error };
const range = (a: string, b: string) => `${formatTime(a)} – ${formatTime(b)}`;
const within = (now: number, s: { start: string; end: string }) => now >= Date.parse(s.start) && now < Date.parse(s.end);

/** A dot that gently pulses: "this is happening now". */
function Pulse({ color }: { color: string }) {
  const beat = useSharedValue(0);
  useEffect(() => { beat.value = withRepeat(withTiming(1, { duration: PULSE_MS }), -1, true); }, [beat]);
  const style = useAnimatedStyle(() => ({ opacity: 1 - beat.value * 0.6, transform: [{ scale: 1 + beat.value * 0.5 }] }));
  return <Animated.View style={[{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: color }, style]} />;
}

/** Eight Choghadiya as one bar that grows in from the left, with a marker at the present moment. */
function Timeline({ slots, now, delay }: { slots: DayGuide["choghadiya"]; now: number; delay: number }) {
  const grow = useSharedValue(0);
  useEffect(() => { grow.value = withDelay(delay, withTiming(1, { duration: MOTION.enterMs * 2 })); }, [grow, delay]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: grow.value }], opacity: grow.value }));
  const [from, to] = [Date.parse(slots[0].start), Date.parse(slots[slots.length - 1].end)];
  const at = (now - from) / (to - from);
  return (
    <View style={{ gap: S.xs }}>
      <View style={{ height: BAR_HEIGHT, justifyContent: "center" }}>
        <Animated.View style={[{ flexDirection: "row", height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, overflow: "hidden", gap: 1, transformOrigin: "left" }, style]}>
          {slots.map((s) => <View key={s.start} style={{ flex: 1, backgroundColor: FILL[s.quality], opacity: s.quality === "good" ? 1 : 0.35 }} />)}
        </Animated.View>
        {at >= 0 && at <= 1 ? (
          <View style={{ position: "absolute", left: `${at * 100}%`, marginLeft: -DOT / 2 }}><Pulse color={C.text_primary} /></View>
        ) : null}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <AppText variant="caption" tone="muted">{formatTime(slots[0].start)}</AppText>
        <AppText variant="caption" tone="muted">{formatTime(slots[slots.length - 1].end)}</AppText>
      </View>
    </View>
  );
}

function Row({ title, detail, time, quality, faded }: { title: string; detail?: string; time: string; quality: GuideQuality; faded?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, opacity: faded ? 0.45 : 1 }}>
      <View style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: FILL[quality] }} />
      <View style={{ flex: 1 }}>
        <AppText>{title}</AppText>
        {detail ? <AppText variant="caption" tone="secondary">{detail}</AppText> : null}
      </View>
      <AppText variant="caption" tone="secondary">{time}</AppText>
    </View>
  );
}

type State = { status: "loading" } | { status: "failed" } | { status: "ready"; guide: DayGuide };

/** The day's guidance: what is favourable now, the best times by purpose, what to avoid, and the day's observance. */
export function DayGuideScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { full } = useDateFormat();
  const { accent } = useTheme();
  const { cityId, rashi } = usePrefs();
  const city = cityId ?? DEFAULTS.cityId;
  const born = useStore(birthDetails).request;
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const bottomSpace = useBottomSpace();

  useEffect(() => {
    if (!API.enabled) return;
    let cancelled = false;
    fetchDayGuide(city, rashi)
      .then((guide) => { if (!cancelled) setState({ status: "ready", guide }); })
      .catch(() => { if (!cancelled) setState({ status: "failed" }); });
    return () => { cancelled = true; };
  }, [city, rashi, born, attempt]);

  // "Now" moves on by itself while the screen is open.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE_MS);
    return () => clearInterval(timer);
  }, []);

  if (!API.enabled) return <View style={{ padding: S.md }}><Notice tone="info" text={t("rashifal.guide.needsServer")} /></View>;
  if (state.status === "loading") {
    return (
      <View style={{ padding: S.md, gap: S.md }} accessibilityLabel={t("rashifal.guide.loading")}>
        <Skeleton height={120} radius={tokens.radius.card} />
        <Skeleton height={96} radius={tokens.radius.card} />
        <Skeleton height={110} radius={tokens.radius.card} />
        <Skeleton height={200} radius={tokens.radius.card} />
      </View>
    );
  }
  if (state.status === "failed") {
    return (
      <View style={{ padding: S.md, gap: S.md }}>
        <Notice tone="error" text={t("rashifal.guide.failed")} />
        <Button label={t("rashifal.guide.retry")} onPress={() => { setState({ status: "loading" }); setAttempt((n) => n + 1); }} />
      </View>
    );
  }

  const { guide } = state;
  const current = guide.choghadiya.find((s) => within(now, s));
  const blocked = guide.windows.find((w) => w.quality === "avoid" && within(now, w));
  const best = guide.best.filter((b) => Date.parse(b.end) > now).slice(0, ASTRO.bestSlotsShown);
  const { chandra_bala: moon, tara_bala: tara } = guide.personal;
  const quality = (q: GuideQuality) => t(`rashifal.guide.quality.${q}`);

  return (
    <ScrollView contentContainerStyle={{ padding: S.md, gap: S.md, paddingBottom: bottomSpace }}>
      <FadeIn index={0}>
        <View style={[{ borderRadius: tokens.radius.card }, shadow("raised")]}>
        <View style={{ borderRadius: tokens.radius.card, overflow: "hidden", padding: S.md, paddingVertical: S.lg, gap: S.xs }}>
          <Gradient fill name="astro_header" />
          <Mandala size={WATERMARK} style={{ position: "absolute", right: -WATERMARK / 4, top: -WATERMARK / 4 }} />
          <AppText variant="caption" tone="onDarkMuted">{full(new Date())} · {loc(cityById(city)?.name ?? { en: city })}</AppText>
          <AppText variant="title_lg" tone="onDark">{t("rashifal.guide.heading")}</AppText>
          <AppText tone="onDarkMuted">
            {t("rashifal.guide.sky", { rashi: t(`rashi.${guide.moon.rashi}`), nakshatra: loc(guide.moon.nakshatra), graha: loc(guide.remedy.graha) })}
          </AppText>
        </View>
        </View>
      </FadeIn>

      {current ? (
        <FadeIn index={1}>
          <Card style={{ gap: S.sm }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
              <Pulse color={FILL[blocked ? "avoid" : current.quality]} />
              <AppText variant="caption" tone="secondary" style={{ flex: 1 }}>{t("rashifal.guide.now")}</AppText>
              <StatusPill label={quality(blocked ? "avoid" : current.quality)} tone={TONE[blocked ? "avoid" : current.quality]} />
            </View>
            <AppText variant="title_md">{blocked ? loc(blocked.name) : loc(current.name)}</AppText>
            <AppText tone="secondary">
              {t(blocked || current.quality !== "good" ? "rashifal.guide.nowAvoid" : "rashifal.guide.nowGood", { until: formatTime((blocked ?? current).end) })}
            </AppText>
          </Card>
        </FadeIn>
      ) : null}

      <FadeIn index={2}>
        <AccentCard style={{ gap: S.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
            <Ionicons name="person-circle-outline" size={ICON + S.xs} color={tokens.brand.default_accent} />
            <AppText variant="title_md" style={{ flex: 1 }}>{t("rashifal.guide.forYou")}</AppText>
          </View>
          {moon ? (
            <Row title={t("rashifal.guide.chandraBala")} detail={t("rashifal.guide.moonHouse", { n: moon.house })} time={quality(moon.quality)} quality={moon.quality} />
          ) : (
            <AppText tone="secondary">{t("rashifal.guide.noRashi")}</AppText>
          )}
          {tara ? <Row title={t("rashifal.guide.taraBala")} detail={t(`rashifal.guide.tara.${tara.tara}`)} time={quality(tara.quality)} quality={tara.quality} /> : null}
          {moon && !tara ? <AppText variant="caption" tone="muted">{t("rashifal.guide.addBirthForTara")}</AppText> : null}
        </AccentCard>
      </FadeIn>

      <FadeIn index={3}>
        <Card style={{ gap: S.sm }}>
          <SectionTitle title={t("rashifal.guide.bestTimes")} />
          <AppText variant="caption" tone="secondary">{t("rashifal.guide.bestTimesHint")}</AppText>
          {best.length === 0 ? <AppText tone="secondary">{t("rashifal.guide.noneLeft")}</AppText> : null}
          {best.map((b) => (
            <View key={b.start} style={{ flexDirection: "row", gap: S.sm }}>
              <Ionicons name={b.night ? "moon" : "sunny"} size={ICON} color={accent.accent_primary} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <AppText>{range(b.start, b.end)} · {loc(b.name)}</AppText>
                <AppText variant="caption" tone="secondary">{loc(b.suits)}</AppText>
              </View>
            </View>
          ))}
        </Card>
      </FadeIn>

      <FadeIn index={4}>
        <Card style={{ gap: S.md }}>
          <SectionTitle title={t("rashifal.guide.dayAtAGlance")} />
          <View style={{ gap: S.xs }}>
            <AppText variant="caption" tone="secondary">{t("rashifal.guide.day")}</AppText>
            <Timeline slots={guide.choghadiya.filter((s) => !s.night)} now={now} delay={MOTION.enterMs} />
          </View>
          <View style={{ gap: S.xs }}>
            <AppText variant="caption" tone="secondary">{t("rashifal.guide.night")}</AppText>
            <Timeline slots={guide.choghadiya.filter((s) => s.night)} now={now} delay={MOTION.enterMs * 2} />
          </View>
          <AppText variant="caption" tone="muted">{t("rashifal.guide.timelineHint")}</AppText>
        </Card>
      </FadeIn>

      <FadeIn index={5}>
        <Card style={{ gap: S.sm }}>
          <SectionTitle title={t("rashifal.guide.windows")} />
          {guide.windows.map((w) => (
            <Row key={w.key} title={loc(w.name)} detail={quality(w.quality)} time={range(w.start, w.end)} quality={w.quality} faded={Date.parse(w.end) < now} />
          ))}
        </Card>
      </FadeIn>

      <FadeIn index={6}>
        <Card variant="warm" style={{ gap: S.sm }}>
          <SectionTitle title={t("rashifal.guide.shanti", { graha: loc(guide.remedy.graha) })} />
          <AppText>{t("rashifal.guide.worship", { deity: loc(guide.remedy.deity) })}</AppText>
          <AppText>{loc(guide.remedy.observance)}</AppText>
          <AppText>{loc(guide.remedy.charity)}</AppText>
          <AppText variant="title_md" tone="accent">{loc(guide.remedy.mantra)}</AppText>
          {guide.remedy.needs_review ? <AppText variant="caption" tone="muted">{t("rashifal.guide.shantiNote")}</AppText> : null}
        </Card>
      </FadeIn>

      <AppText variant="caption" tone="muted" style={{ textAlign: "center" }}>{t("rashifal.guide.calculatedNote")}</AppText>
    </ScrollView>
  );
}
