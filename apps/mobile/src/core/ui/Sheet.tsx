import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import { useTranslation } from "react-i18next";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { tokens } from "@modeula/ui-tokens";
import { MOTION } from "@/config";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText } from "./AppText";
import { IconButton } from "./IconButton";

const S = tokens.spacing;
const RADIUS = tokens.radius.hero;
const HANDLE_WIDTH = 40;
const HANDLE_HEIGHT = 4;
/** Dragged further than this share of its height, or flicked this fast, the sheet closes. */
const CLOSE_AT = 0.28;
const FLICK = 900;
const DEFAULT_HEIGHT = 0.72;

interface Props {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** Share of the screen's height the sheet takes. Leave out for a sheet as tall as its content. */
  heightFraction?: number;
  /** Fixed under the scrolled content and above the keyboard, e.g. a comment box. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * A panel that slides up from the bottom over a dimmed screen. It springs up,
 * follows a downward drag on its handle, and closes on a tap outside. Its
 * content stays above the keyboard and the home indicator. Only transform and
 * opacity are animated.
 */
export function Sheet({ visible, onClose, title, heightFraction, footer, children }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const height = heightFraction ? screen * heightFraction : undefined;
  const travel = height ?? screen * DEFAULT_HEIGHT;
  // Kept on screen while it slides away, then taken down.
  const [mounted, setMounted] = useState(visible);
  const offset = useSharedValue(travel);
  const dim = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      offset.value = withSpring(0, MOTION.sheetSpring);
      dim.value = withTiming(1, { duration: MOTION.sheetCloseMs });
    } else {
      dim.value = withTiming(0, { duration: MOTION.sheetCloseMs });
      offset.value = withTiming(travel, { duration: MOTION.sheetCloseMs }, (finished) => { if (finished) scheduleOnRN(setMounted, false); });
    }
  }, [visible, travel, offset, dim]);

  const drag = Gesture.Pan()
    .onChange((e) => { offset.value = Math.max(0, offset.value + e.changeY); })
    .onEnd((e) => {
      if (offset.value > travel * CLOSE_AT || e.velocityY > FLICK) scheduleOnRN(onClose);
      else offset.value = withSpring(0, MOTION.sheetSpring);
    });

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: dim.value }));
  if (!mounted) return null;

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1, justifyContent: "flex-end" }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrim]}>
            <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityRole="button" accessibilityLabel={t("common.close")} />
          </Animated.View>
          <Animated.View
            style={[
              { height, maxHeight: screen - insets.top - S.lg, backgroundColor: colors.bg_canvas, borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS, borderWidth: 1, borderBottomWidth: 0, borderColor: colors.border_parchment, paddingBottom: insets.bottom + S.sm },
              panel,
            ]}
          >
            <GestureDetector gesture={drag}>
              <View>
                <View style={{ alignItems: "center", paddingTop: S.sm, paddingBottom: S.xs }}>
                  <View style={{ width: HANDLE_WIDTH, height: HANDLE_HEIGHT, borderRadius: HANDLE_HEIGHT / 2, backgroundColor: colors.border_default }} />
                </View>
                {title ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingHorizontal: S.md, paddingBottom: S.sm }}>
                    <AppText variant="title_md" style={{ flex: 1 }} numberOfLines={1}>{title}</AppText>
                    <IconButton icon="close" label={t("common.close")} onPress={onClose} />
                  </View>
                ) : null}
              </View>
            </GestureDetector>
            <View style={height ? { flex: 1 } : undefined}>{children}</View>
            {footer}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}
