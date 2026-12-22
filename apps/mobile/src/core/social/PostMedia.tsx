import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useRef, useState } from "react";
import { Image, Pressable, ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { tokens } from "@modeula/ui-tokens";
import { MOTION, SOCIAL } from "@/config";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText } from "@/core/ui";

const S = tokens.spacing;
const C = tokens.colors;
const DOT = 6;
const FADE_MS = 180;

/** Runs `onDouble` when two taps land close together. A single tap does nothing. */
export function useDoubleTap(onDouble: () => void) {
  const last = useRef(0);
  return useCallback(() => {
    const now = Date.now();
    if (now - last.current < SOCIAL.doubleTapMs) { last.current = 0; onDouble(); } else last.current = now;
  }, [onDouble]);
}

/** The heart that springs up over a picture on a double tap, then fades. */
export function useHeartBurst() {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);
  const play = useCallback(() => {
    scale.value = 0;
    scale.value = withSpring(1, MOTION.burstSpring);
    opacity.value = withSequence(withTiming(1, { duration: FADE_MS }), withDelay(SOCIAL.heartBurstMs, withTiming(0, { duration: FADE_MS })));
  }, [scale, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));
  const heart = (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }, style]}>
      <Ionicons name="heart" size={SOCIAL.heartBurstSize} color={C.on_dark} style={{ textShadowColor: C.scrim, textShadowRadius: 12 }} />
    </Animated.View>
  );
  return { play, heart };
}

interface Props { images: string[]; onDoubleTap: () => void; label: string; children?: React.ReactNode }

/**
 * A post's pictures, edge to edge: one, or up to five swiped sideways with
 * dots beneath and a count in the corner. Two quick taps are a like.
 */
export const PostMedia = React.memo(function PostMedia({ images, onDoubleTap, label, children }: Props) {
  const { colors, accent } = useTheme();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const press = useDoubleTap(onDoubleTap);
  const many = images.length > 1;
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => { if (width > 0) setIndex(Math.round(e.nativeEvent.contentOffset.x / width)); };

  return (
    <View>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ width: "100%", aspectRatio: SOCIAL.postImageAspectRatio, backgroundColor: colors.bg_subtle }}>
        {width > 0 ? (
          <ScrollView horizontal pagingEnabled scrollEnabled={many} showsHorizontalScrollIndicator={false} onMomentumScrollEnd={settle} scrollEventThrottle={16}>
            {images.map((uri, i) => (
              <Pressable key={uri} onPress={press} accessibilityRole="image" accessibilityLabel={many ? `${label} ${i + 1}/${images.length}` : label}>
                <Image source={{ uri }} resizeMode="cover" style={{ width, height: width / SOCIAL.postImageAspectRatio }} />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        {many ? (
          <View style={{ position: "absolute", top: S.sm, right: S.sm, backgroundColor: C.tile_scrim, borderRadius: tokens.radius.pill, paddingHorizontal: S.sm, paddingVertical: S.xxs }}>
            <AppText variant="caption" tone="onDark">{index + 1}/{images.length}</AppText>
          </View>
        ) : null}
        {children}
      </View>
      {many ? (
        <View style={{ flexDirection: "row", justifyContent: "center", gap: S.xs, paddingTop: S.sm }}>
          {images.map((uri, i) => (
            <View key={uri} style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: i === index ? accent.accent_primary : colors.border_default }} />
          ))}
        </View>
      ) : null}
    </View>
  );
});
