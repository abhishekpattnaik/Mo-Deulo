import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter, type Href } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View, useWindowDimensions } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { API, ASSISTANT, DEFAULTS, ROUTES } from "@/config";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { textStyle } from "@/core/theme/typography";
import { AppText, Chip, Gradient, IconButton, PressableScale } from "@/core/ui";
import { Waveform } from "./components/Waveform";
import { ask, type ChipKey } from "./data/ask";

const S = tokens.spacing;
const C = tokens.colors;
const SHEET_RADIUS = tokens.radius.hero;
const BUBBLE_RADIUS = tokens.radius.card;
const BUBBLE_MAX_WIDTH = "86%";
const FAB_ICON = 26;
const SEND_SIZE = 44;
const HANDLE_WIDTH = 40;
const HANDLE_HEIGHT = 4;

/** Where each action chip leads. Chips carry route values only. */
const CHIP_ROUTES: Record<ChipKey, string> = {
  panji: ROUTES.panji, darshan: ROUTES.darshan, book: ROUTES.book, bookings: ROUTES.bookings,
};

interface Message { id: number; from: "user" | "assistant"; text: string; chips?: ChipKey[] }

/**
 * The assistant: a floating button on every screen (except payment and the
 * 3D view) that opens a bottom sheet with a chat. Answers come from the
 * server, which builds them only from database rows.
 */
export function AssistantOverlay() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { colors, accent } = useTheme();
  const { locale, cityId } = usePrefs();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const nextId = useRef(1);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const voiceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (voiceTimer.current) clearTimeout(voiceTimer.current); }, []);

  // The sheet slides up: transform only, on the UI thread.
  const sheetHeight = height * ASSISTANT.sheetHeightFraction;
  const offset = useSharedValue(sheetHeight);
  useEffect(() => { offset.value = withTiming(open ? 0 : sheetHeight, { duration: ASSISTANT.sheetOpenMs }); }, [open, offset, sheetHeight]);
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));

  const send = useCallback(async (raw: string) => {
    const question = raw.trim().slice(0, ASSISTANT.maxQuestionLength);
    if (!question || busy) return;
    setInput("");
    setNotice(null);
    setMessages((m) => [...m, { id: nextId.current++, from: "user", text: question }]);
    setBusy(true);
    const answer = await ask(question, locale, cityId ?? DEFAULTS.cityId);
    setMessages((m) => [...m, { id: nextId.current++, from: "assistant", text: answer.isKey ? t(answer.text) : answer.text, chips: answer.chips }]);
    setBusy(false);
  }, [busy, locale, cityId, t]);

  /** Sample voice: plays the listening animation, then explains that voice comes later. */
  const startVoice = () => {
    if (listening) return;
    setNotice(null);
    setListening(true);
    voiceTimer.current = setTimeout(() => { setListening(false); setNotice(t("assistant.voiceSoon")); }, ASSISTANT.voiceDemoMs);
  };

  const go = (chip: ChipKey) => { setOpen(false); router.navigate(CHIP_ROUTES[chip] as Href); };

  if (ASSISTANT.hiddenOnRoutes.some((r) => pathname.startsWith(r))) return null;
  const suggestions = t("assistant.suggestions", { returnObjects: true }) as string[];

  return (
    <>
      <PressableScale
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t("assistant.open")}
        style={[
          {
            position: "absolute", right: S.md, bottom: ASSISTANT.buttonBottomOffset + insets.bottom,
            width: ASSISTANT.buttonSize, height: ASSISTANT.buttonSize, borderRadius: ASSISTANT.buttonSize / 2,
            alignItems: "center", justifyContent: "center",
          },
          shadow("raised"),
        ]}
      >
        <Gradient fill name="feature_assistant" style={{ borderRadius: ASSISTANT.buttonSize / 2 }} />
        <Ionicons name="chatbubble-ellipses" size={FAB_ICON} color={C.on_dark} />
      </PressableScale>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <KeyboardAvoidingView style={{ flex: 1, justifyContent: "flex-end" }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Pressable style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.scrim }} onPress={() => setOpen(false)} accessibilityLabel={t("assistant.close")} />
          <Animated.View style={[
            { height: sheetHeight, backgroundColor: colors.bg_canvas, borderTopLeftRadius: SHEET_RADIUS, borderTopRightRadius: SHEET_RADIUS, paddingBottom: insets.bottom + S.sm },
            sheetStyle,
          ]}>
            <View style={{ alignItems: "center", paddingTop: S.sm }}>
              <View style={{ width: HANDLE_WIDTH, height: HANDLE_HEIGHT, borderRadius: HANDLE_HEIGHT / 2, backgroundColor: colors.border_default }} />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingHorizontal: S.md, paddingVertical: S.sm }}>
              <AppText variant="title_md" style={{ flex: 1 }}>{t("assistant.title")}</AppText>
              <IconButton icon="close" label={t("assistant.close")} onPress={() => setOpen(false)} />
            </View>

            <ScrollView
              ref={scroll}
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingHorizontal: S.md, paddingBottom: S.sm, gap: S.sm }}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
            >
              <View style={{ alignSelf: "flex-start", maxWidth: BUBBLE_MAX_WIDTH, backgroundColor: colors.bg_surface, borderRadius: BUBBLE_RADIUS, borderWidth: 1, borderColor: colors.border_default, padding: S.sm + S.xs }}>
                <AppText>{t("assistant.greeting")}</AppText>
              </View>
              {!API.enabled && <AppText variant="caption" tone="warning">{t("assistant.sampleNote")}</AppText>}

              {messages.length === 0 && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
                  {suggestions.map((q) => <Chip key={q} label={q} selected={false} onPress={() => void send(q)} />)}
                </View>
              )}

              {messages.map((m) => {
                const mine = m.from === "user";
                return (
                  <View key={m.id} style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: BUBBLE_MAX_WIDTH, gap: S.xs }}>
                    <View style={{
                      backgroundColor: mine ? accent.accent_primary : colors.bg_surface, borderRadius: BUBBLE_RADIUS, padding: S.sm + S.xs,
                      borderWidth: mine ? 0 : 1, borderColor: colors.border_default,
                    }}>
                      <AppText tone={mine ? "onAccent" : "primary"}>{m.text}</AppText>
                    </View>
                    {!!m.chips?.length && (
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.xs }}>
                        {m.chips.map((c) => <Chip key={c} label={t(`assistant.chips.${c}`)} selected={false} onPress={() => go(c)} />)}
                      </View>
                    )}
                  </View>
                );
              })}
              {busy && <AppText variant="caption" tone="muted">{t("assistant.thinking")}</AppText>}
              {listening && <Waveform />}
              {!!notice && <AppText variant="caption" tone="secondary">{notice}</AppText>}
            </ScrollView>

            <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingHorizontal: S.md, paddingTop: S.sm }}>
              <IconButton icon={listening ? "mic" : "mic-outline"} label={t("assistant.speak")} onPress={startVoice} active={listening} />
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder={t("assistant.placeholder")}
                placeholderTextColor={colors.text_muted}
                accessibilityLabel={t("assistant.placeholder")}
                maxLength={ASSISTANT.maxQuestionLength}
                returnKeyType="send"
                onSubmitEditing={() => void send(input)}
                style={[textStyle("body", locale), {
                  flex: 1, minHeight: SEND_SIZE, borderWidth: 1, borderColor: colors.border_default, borderRadius: tokens.radius.pill,
                  backgroundColor: colors.bg_surface, color: colors.text_primary, paddingHorizontal: S.md,
                }]}
              />
              <PressableScale
                onPress={() => void send(input)}
                disabled={busy || !input.trim()}
                accessibilityRole="button"
                accessibilityLabel={t("assistant.send")}
                style={{
                  width: SEND_SIZE, height: SEND_SIZE, borderRadius: SEND_SIZE / 2, alignItems: "center", justifyContent: "center",
                  backgroundColor: accent.accent_primary, opacity: busy || !input.trim() ? 0.45 : 1,
                }}
              >
                <Ionicons name="arrow-up" size={S.md + S.xs} color={accent.on_accent_text} />
              </PressableScale>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
