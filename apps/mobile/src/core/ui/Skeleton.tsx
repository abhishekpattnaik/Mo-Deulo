import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { tokens } from "@modeula/ui-tokens";
import { MOTION } from "@/config";

const C = tokens.colors;
const SHINE = [C.transparent, C.skeleton_shine, C.transparent] as const;
const ACROSS = { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } };

interface Props { width?: DimensionValue; height?: DimensionValue; radius?: number; style?: StyleProp<ViewStyle> }

/**
 * A placeholder in the shape of what is loading, with a band of light that
 * sweeps across it. The band only moves sideways (a transform), so many of
 * these on one screen stay cheap.
 */
export const Skeleton = React.memo(function Skeleton({ width = "100%", height = tokens.spacing.md, radius = tokens.radius.control, style }: Props) {
  const [span, setSpan] = useState(0);
  const sweep = useSharedValue(0);
  useEffect(() => {
    sweep.value = withRepeat(withTiming(1, { duration: MOTION.shimmerMs, easing: Easing.inOut(Easing.ease) }), -1, false);
  }, [sweep]);
  const band = useAnimatedStyle(() => ({ transform: [{ translateX: (sweep.value * 2 - 1) * span }] }));
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setSpan(e.nativeEvent.layout.width)}
      style={[{ width, height, borderRadius: radius, backgroundColor: C.skeleton, overflow: "hidden" }, style]}
    >
      {span > 0 ? (
        <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, left: 0, width: span }, band]}>
          <LinearGradient colors={SHINE} {...ACROSS} style={{ flex: 1 }} />
        </Animated.View>
      ) : null}
    </View>
  );
});
