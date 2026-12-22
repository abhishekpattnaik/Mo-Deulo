import { Circle, Group, LinearGradient, Path, Rect, RoundedRect, vec } from "@shopify/react-native-skia";
import React from "react";
import { tokens } from "@modeula/ui-tokens";

const I = tokens.illustration;
const STONE = I.stone;
const STONE_DARK = I.stone_dark;
const SKY = [I.sky_top, I.sky_mid, I.sky_bottom];

/** Temple backdrop: sky, ground and a Kalinga-style deula drawn in a 200x280 design box. */
export const Backdrop = React.memo(function Backdrop({ width, height }: { width: number; height: number }) {
  const ground = height * 0.86;
  const scale = Math.min((width * 0.78) / 200, (height * 0.74) / 280);
  return (
    <Group>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={SKY} />
      </Rect>
      <Circle cx={width * 0.8} cy={height * 0.16} r={width * 0.09} color={I.sun} opacity={0.7} />
      <Rect x={0} y={ground} width={width} height={height - ground} color={I.ground} />
      <Group transform={[{ translateX: width / 2 - 100 * scale }, { translateY: ground - 280 * scale }, { scale }]}>
        {/* Jagamohana (assembly hall) with a stepped pidha roof */}
        <Rect x={0} y={200} width={64} height={80} color={STONE} />
        <Path path="M -6 200 L 70 200 L 60 182 L 4 182 Z" color={STONE_DARK} />
        <Path path="M 6 182 L 58 182 L 50 166 L 14 166 Z" color={STONE} />
        <Path path="M 16 166 L 48 166 L 32 148 Z" color={STONE_DARK} />
        {/* Rekha deula (main tower) */}
        <Path path="M 60 280 L 60 130 C 60 72 84 36 110 16 C 136 36 160 72 160 130 L 160 280 Z" color={STONE} />
        <Path path="M 84 280 L 84 132 C 84 86 96 54 110 36 C 124 54 136 86 136 132 L 136 280 Z" color={STONE_DARK} opacity={0.55} />
        <RoundedRect x={94} y={8} width={32} height={11} r={5.5} color={STONE_DARK} />
        <Circle cx={110} cy={2} r={6} color={I.gold} />
        {/* Doorways */}
        <RoundedRect x={97} y={212} width={26} height={68} r={13} color={I.cream} />
        <RoundedRect x={22} y={236} width={20} height={44} r={10} color={I.cream} />
        {/* Plinth */}
        <Rect x={-12} y={276} width={184} height={6} color={STONE_DARK} />
      </Group>
    </Group>
  );
});
