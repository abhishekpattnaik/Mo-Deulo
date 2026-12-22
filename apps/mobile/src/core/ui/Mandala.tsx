import React from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Svg, { Circle, Ellipse, G } from "react-native-svg";
import { tokens } from "@modeula/ui-tokens";

const BOX = 200;
const MID = BOX / 2;
const RINGS = [
  { petals: 16, length: 92, width: 26 },
  { petals: 12, length: 66, width: 22 },
  { petals: 8, length: 40, width: 16 },
] as const;
const STROKE = 1.6;

/**
 * A line-drawn mandala, used faintly behind headers and call-to-action cards.
 * `onDark` picks the watermark colour for a saffron or dark surface; the
 * other is for parchment.
 */
export const Mandala = React.memo(function Mandala({ size, onDark = true, style }: { size: number; onDark?: boolean; style?: StyleProp<ViewStyle> }) {
  const color = onDark ? tokens.colors.watermark_on_dark : tokens.colors.watermark_on_light;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${BOX} ${BOX}`} style={style} pointerEvents="none">
      {RINGS.map((ring) => (
        <G key={ring.petals}>
          {Array.from({ length: ring.petals }, (_, i) => (
            <Ellipse
              key={i} cx={MID} cy={MID - ring.length / 2} rx={ring.width / 2} ry={ring.length / 2}
              fill="none" stroke={color} strokeWidth={STROKE} transform={`rotate(${(360 / ring.petals) * i} ${MID} ${MID})`}
            />
          ))}
        </G>
      ))}
      <Circle cx={MID} cy={MID} r={96} fill="none" stroke={color} strokeWidth={STROKE} />
      <Circle cx={MID} cy={MID} r={70} fill="none" stroke={color} strokeWidth={STROKE} strokeDasharray="2 5" />
      <Circle cx={MID} cy={MID} r={14} fill="none" stroke={color} strokeWidth={STROKE} />
      <Circle cx={MID} cy={MID} r={5} fill={color} />
    </Svg>
  );
});
