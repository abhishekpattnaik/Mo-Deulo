import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import { tokens } from "@modeula/ui-tokens";
import { ASSISTANT } from "@/config";
import { useTheme } from "@/core/theme/ThemeProvider";

const BAR_WIDTH = 5;
const BAR_HEIGHT = 28;
const MIN_SCALE = 0.25;
const BEAT_MS = 380;
const STAGGER_MS = 90;

function Bar({ index }: { index: number }) {
  const { accent } = useTheme();
  const scale = useSharedValue(MIN_SCALE);
  useEffect(() => {
    scale.value = withDelay(index * STAGGER_MS, withRepeat(withTiming(1, { duration: BEAT_MS }), -1, true));
  }, [index, scale]);
  // Animates transform only, on the UI thread.
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: scale.value }] }));
  return <Animated.View style={[{ width: BAR_WIDTH, height: BAR_HEIGHT, borderRadius: BAR_WIDTH / 2, backgroundColor: accent.accent_primary }, style]} />;
}

/** Listening animation shown while the mic is "on". */
export const Waveform = React.memo(function Waveform() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tokens.spacing.xs + 2, height: BAR_HEIGHT }}>
      {Array.from({ length: ASSISTANT.waveformBars }, (_, i) => <Bar key={i} index={i} />)}
    </View>
  );
});
