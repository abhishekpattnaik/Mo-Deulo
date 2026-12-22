import React from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { MOTION } from "@/config";

const APressable = Animated.createAnimatedComponent(Pressable);

/** Press feedback on the UI thread; animates transform and opacity only. */
export function PressableScale({ style, onPressIn, onPressOut, ...rest }: PressableProps & { style?: StyleProp<ViewStyle> }) {
  const pressed = useSharedValue(0);
  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * MOTION.pressScale }],
    opacity: 1 - pressed.value * MOTION.pressDim,
  }));
  return (
    <APressable
      {...rest}
      onPressIn={(e) => { pressed.value = withSpring(1, MOTION.pressSpring); onPressIn?.(e); }}
      onPressOut={(e) => { pressed.value = withSpring(0, MOTION.pressSpring); onPressOut?.(e); }}
      style={[style, anim]}
    />
  );
}
