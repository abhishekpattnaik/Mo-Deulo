import React from "react";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

/** A kalash: the pot with mango leaves and a coconut that begins a puja. Drawn in one colour, for use as an icon. */
export const KalashIcon = React.memo(function KalashIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityRole="image">
      <Path d="M24 16c-5-1-9-5-10-10 5 0 9 3 10 8 1-5 5-8 10-8-1 5-5 9-10 10Z" fill={color} opacity={0.75} />
      <Ellipse cx="24" cy="13" rx="5" ry="6" fill={color} />
      <Rect x="17" y="17" width="14" height="4" rx="2" fill={color} />
      <Path d="M18 21c-6 3-9 8-9 13 0 7 6 10 15 10s15-3 15-10c0-5-3-10-9-13Z" fill={color} />
      <Rect x="9.5" y="30" width="29" height="2.5" fill={color} opacity={0.45} />
      <Circle cx="24" cy="37" r="1.6" fill={color} opacity={0.45} />
    </Svg>
  );
});
