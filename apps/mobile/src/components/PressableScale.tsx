import React from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

const APressable = Animated.createAnimatedComponent(Pressable);

/** Press feedback on the UI thread; animates transform + opacity only. */
export function PressableScale({ style, onPressIn, onPressOut, ...rest }: PressableProps & { style?: StyleProp<ViewStyle> }) {
  const pressed = useSharedValue(0);
  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.03 }],
    opacity: 1 - pressed.value * 0.15,
  }));
  return (
    <APressable
      {...rest}
      onPressIn={(e) => { pressed.value = withSpring(1, { damping: 20, stiffness: 400 }); onPressIn?.(e); }}
      onPressOut={(e) => { pressed.value = withSpring(0, { damping: 20, stiffness: 400 }); onPressOut?.(e); }}
      style={[style, anim]}
    />
  );
}
