import React from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { tokens } from "@modeula/ui-tokens";

/**
 * Vector placeholders (Kalinga-style rekha / pidha deula silhouettes).
 * Replace with real temple artwork later; keyed by Temple.image_key.
 */
export const TempleArt = React.memo(function TempleArt({ imageKey, color, size = 72 }: { imageKey: string; color: string; size?: number }) {
  const pidha = imageKey === "temple_pidha";
  return (
    <Svg width={size} height={size} viewBox="0 0 72 72" accessibilityRole="image">
      <Rect x="8" y="62" width="56" height="4" rx="2" fill={color} opacity={0.35} />
      {pidha ? (
        <>
          <Path d="M16 62V42h40v20Z" fill={color} opacity={0.55} />
          <Path d="M14 42h44l-6-7H20Z" fill={color} opacity={0.75} />
          <Path d="M20 35h32l-6-7H26Z" fill={color} opacity={0.85} />
          <Path d="M26 28h20l-5-7H31Z" fill={color} />
          <Circle cx="36" cy="17" r="4" fill={color} />
          <Rect x="35.25" y="6" width="1.5" height="8" fill={color} />
          <Rect x="31" y="48" width="10" height="14" rx="5" fill={tokens.colors.on_dark} opacity={0.85} />
        </>
      ) : (
        <>
          <Path d="M24 62V38c0-12 5-20 12-24 7 4 12 12 12 24v24Z" fill={color} opacity={0.8} />
          <Path d="M30 62V40c0-9 2.5-15 6-19 3.5 4 6 10 6 19v22Z" fill={color} />
          <Circle cx="36" cy="11" r="3.5" fill={color} />
          <Rect x="35.25" y="2" width="1.5" height="7" fill={color} />
          <Path d="M36.75 2.5 43 4.5l-6.25 2Z" fill={color} />
          <Rect x="10" y="48" width="14" height="14" fill={color} opacity={0.55} />
          <Path d="M8 48h18l-9-8Z" fill={color} opacity={0.7} />
          <Rect x="32" y="50" width="8" height="12" rx="4" fill={tokens.colors.on_dark} opacity={0.85} />
        </>
      )}
    </Svg>
  );
});
