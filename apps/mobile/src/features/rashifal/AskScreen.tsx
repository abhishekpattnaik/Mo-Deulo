import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { API, ASTRO, DEFAULTS, MOTION } from "@/config";
import { birthDetails } from "@/core/contracts";
import { useStore } from "@/core/data";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { textStyle } from "@/core/theme/typography";
import { AppText, Chip, Notice, PressableScale } from "@/core/ui";
import { askGuide, useChat, useChatBusy, type ChatMessage } from "./data/guide";

const S = tokens.spacing;
const C = tokens.colors;
const SEND = 44;
const SEND_ICON = 20;
const DOT = 7;
const DOT_MS = 450;
const BUBBLE_MAX = "86%";
/** Room for the keyboard-avoiding offset: the switch at the top of the tab. */
const KEYBOARD_OFFSET = 110;

/** True while the on-screen keyboard is up. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const [show, hide] = Platform.OS === "ios" ? (["keyboardWillShow", "keyboardWillHide"] as const) : (["keyboardDidShow", "keyboardDidHide"] as const);
    const subscriptions = [Keyboard.addListener(show, () => setOpen(true)), Keyboard.addListener(hide, () => setOpen(false))];
    return () => subscriptions.forEach((s) => s.remove());
  }, []);
  return open;
}

/** One of three dots that rise and fall in turn while the guide is writing. */
function Dot({ index }: { index: number }) {
  const { colors } = useTheme();
  const lift = useSharedValue(0);
  useEffect(() => { lift.value = withDelay(index * (DOT_MS / 3), withRepeat(withTiming(1, { duration: DOT_MS }), -1, true)); }, [lift, index]);
  const style = useAnimatedStyle(() => ({ opacity: 0.35 + lift.value * 0.65, transform: [{ translateY: -lift.value * 3 }] }));
  return <Animated.View style={[{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.text_muted }, style]} />;
}

function Bubble({ message, englishNote }: { message: ChatMessage; englishNote: string }) {
  const { colors, accent } = useTheme();
  const mine = message.from === "me";
  return (
    <Animated.View
      entering={FadeInDown.duration(MOTION.enterMs)}
      style={{
        alignSelf: mine ? "flex-end" : "flex-start", maxWidth: BUBBLE_MAX, gap: S.xs,
        paddingHorizontal: S.md, paddingVertical: S.sm, borderRadius: tokens.radius.card,
        backgroundColor: mine ? accent.accent_primary : message.notice ? colors.bg_subtle : colors.bg_surface,
        borderWidth: mine ? 0 : 1, borderColor: colors.border_default,
      }}
    >
      <AppText tone={mine ? "onAccent" : message.notice ? "secondary" : "primary"}>{message.text}</AppText>
      {message.inEnglish ? <AppText variant="caption" tone="muted">{englishNote}</AppText> : null}
    </Animated.View>
  );
}

/** Ask the guide: a chat answered from the day's calculated guidance and, when birth details exist, the Kundli. */
export function AskScreen() {
  const { t } = useTranslation();
  const { colors, accent } = useTheme();
  const insets = useSafeAreaInsets();
  const { cityId, rashi, locale } = usePrefs();
  const born = useStore(birthDetails).complete;
  const messages = useChat();
  const busy = useChatBusy();
  const [draft, setDraft] = useState("");
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const typing = useKeyboardOpen();

  if (!API.enabled) return <View style={{ padding: S.md }}><Notice tone="info" text={t("rashifal.guide.needsServer")} /></View>;

  const send = (text: string) => {
    setDraft("");
    void askGuide(text, cityId ?? DEFAULTS.cityId, rashi, {
      outOfScope: t("rashifal.ask.outOfScope"), unsure: t("rashifal.ask.unsure"), unavailable: t("rashifal.ask.unavailable"),
    });
  };
  const suggestions = (t("rashifal.ask.suggestions", { returnObjects: true }) as string[]).concat(born ? [t("rashifal.ask.chartSuggestion")] : []);
  const canSend = draft.trim().length > 0 && !busy;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={KEYBOARD_OFFSET}>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ padding: S.md, gap: S.sm, flexGrow: 1 }}
      >
        {messages.length === 0 ? (
          <View style={{ gap: S.md }}>
            <View style={{ gap: S.xs }}>
              <AppText variant="title_lg">{t("rashifal.ask.heading")}</AppText>
              <AppText tone="secondary">{t(born ? "rashifal.ask.introChart" : "rashifal.ask.intro")}</AppText>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
              {suggestions.map((s) => <Chip key={s} label={s} selected={false} onPress={() => send(s)} />)}
            </View>
          </View>
        ) : null}
        {messages.map((m) => <Bubble key={m.id} message={m} englishNote={t("rashifal.ask.inEnglish")} />)}
        {busy ? (
          <View style={{ alignSelf: "flex-start", flexDirection: "row", gap: S.xs, padding: S.md }} accessibilityLabel={t("rashifal.ask.thinking")}>
            {[0, 1, 2].map((i) => <Dot key={i} index={i} />)}
          </View>
        ) : null}
      </ScrollView>

      {/* The bottom inset is the floating tab bar's height. The keyboard covers the tab bar, so while typing the field sits right on the keyboard. */}
      <View style={{ paddingHorizontal: S.md, paddingTop: S.sm, paddingBottom: typing ? S.sm : insets.bottom + S.sm, gap: S.xs }}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: S.sm }}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={t("rashifal.ask.placeholder")}
            placeholderTextColor={colors.text_muted}
            maxLength={ASTRO.maxQuestionLength}
            multiline
            accessibilityLabel={t("rashifal.ask.placeholder")}
            style={[
              textStyle("body", locale),
              { flex: 1, minHeight: SEND, maxHeight: SEND * 3, color: colors.text_primary, backgroundColor: colors.bg_surface, borderColor: colors.border_default, borderWidth: 1, borderRadius: tokens.radius.card, paddingHorizontal: S.md, paddingVertical: S.sm },
            ]}
          />
          <PressableScale
            onPress={() => send(draft)}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel={t("rashifal.ask.send")}
            style={{ width: SEND, height: SEND, borderRadius: SEND / 2, alignItems: "center", justifyContent: "center", backgroundColor: accent.accent_primary, opacity: canSend ? 1 : 0.4 }}
          >
            <Ionicons name="arrow-up" size={SEND_ICON} color={C.on_dark} />
          </PressableScale>
        </View>
        {typing ? null : <AppText variant="caption" tone="muted">{t(born ? "rashifal.ask.disclaimerChart" : "rashifal.ask.disclaimer")}</AppText>}
      </View>
    </KeyboardAvoidingView>
  );
}
