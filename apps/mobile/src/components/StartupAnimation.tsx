import { useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useCallback, useEffect, useRef } from "react";
import { Pressable, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const SOURCE = require("../../assets/startup-animation.mp4");
/** Matches the video's own background so the letterbox edges and native splash blend in. */
export const STARTUP_BACKGROUND = "#EDEEEC";
/** If playback never starts or stalls, never trap the user behind the animation. */
const SAFETY_TIMEOUT_MS = 12_000;
const FADE_MS = 350;

/**
 * Full-screen logo animation shown once per cold start, on top of the app.
 * Tap anywhere to skip. Muted, so launching the app never makes a sound.
 */
export function StartupAnimation({ onDone }: { onDone: () => void }) {
  const opacity = useSharedValue(1);
  const finished = useRef(false);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    opacity.value = withTiming(0, { duration: FADE_MS }, () => {
      "worklet";
      scheduleOnRN(onDone);
    });
  }, [onDone, opacity]);

  const player = useVideoPlayer(SOURCE, (p) => {
    p.loop = false;
    p.muted = true;
    p.play();
  });

  useEventListener(player, "playToEnd", finish);
  useEventListener(player, "statusChange", ({ status }) => {
    if (status === "error") finish();
  });

  useEffect(() => {
    const id = setTimeout(finish, SAFETY_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [finish]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: STARTUP_BACKGROUND, zIndex: 100 }, style]}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        allowsPictureInPicture={false}
        fullscreenOptions={{ enable: false }}
      />
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={finish}
        accessibilityRole="button"
        accessibilityLabel="Skip intro"
      />
    </Animated.View>
  );
}
