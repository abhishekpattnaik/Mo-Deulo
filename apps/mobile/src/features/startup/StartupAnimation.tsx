import { useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useCallback, useEffect, useRef } from "react";
import { Pressable, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { tokens } from "@modeula/ui-tokens";
import { STARTUP } from "@/config";

const SOURCE = require("../../../assets/startup-animation.mp4");
const ON_TOP = 100;

/**
 * Full-screen logo animation shown once per cold start, on top of the app.
 * Tap anywhere to skip. Timings and sound are set by STARTUP in config.
 */
export function StartupAnimation({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const opacity = useSharedValue(1);
  const finished = useRef(false);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    opacity.value = withTiming(0, { duration: STARTUP.fadeMs }, () => {
      "worklet";
      scheduleOnRN(onDone);
    });
  }, [onDone, opacity]);

  const player = useVideoPlayer(SOURCE, (p) => {
    p.loop = false;
    p.muted = STARTUP.muted;
    p.play();
  });

  useEventListener(player, "playToEnd", finish);
  useEventListener(player, "statusChange", ({ status }) => {
    if (status === "error") finish();
  });

  // If playback never starts or stalls, never trap the user behind the animation.
  useEffect(() => {
    const id = setTimeout(finish, STARTUP.safetyTimeoutMs);
    return () => clearTimeout(id);
  }, [finish]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: tokens.colors.startup_background, zIndex: ON_TOP }, style]}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        allowsPictureInPicture={false}
        fullscreenOptions={{ enable: false }}
      />
      <Pressable style={StyleSheet.absoluteFill} onPress={finish} accessibilityRole="button" accessibilityLabel={t("common.skipIntro")} />
    </Animated.View>
  );
}
