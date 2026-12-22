import React from "react";
import Animated, { FadeInDown } from "react-native-reanimated";
import { MOTION } from "@/config";

/** Staggered entrance for cards. `index` is the card's position on the screen. */
export function FadeIn({ index = 0, children }: { index?: number; children: React.ReactNode }) {
  return (
    <Animated.View entering={FadeInDown.delay(index * MOTION.enterStaggerMs).duration(MOTION.enterMs)}>
      {children}
    </Animated.View>
  );
}
