import { LinearGradient, type LinearGradientProps } from "expo-linear-gradient";
import React from "react";
import { StyleSheet } from "react-native";
import { gradient, type GradientName } from "@modeula/ui-tokens";

type Direction = "vertical" | "horizontal" | "diagonal";
const POINTS: Record<Direction, { start: { x: number; y: number }; end: { x: number; y: number } }> = {
  vertical: { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
  horizontal: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } },
  diagonal: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
};

interface Props extends Omit<LinearGradientProps, "colors" | "start" | "end"> {
  /** A named gradient from tokens.json, or explicit stops built from theme colours. */
  name?: GradientName;
  colors?: readonly [string, string, ...string[]];
  direction?: Direction;
  /** Fill the parent, behind its children. */
  fill?: boolean;
}

/** The only place gradients are drawn. Stops always come from design tokens or the theme. */
export const Gradient = React.memo(function Gradient({ name, colors, direction = "diagonal", fill, style, ...rest }: Props) {
  const stops = colors ?? gradient(name ?? "canvas");
  return (
    <LinearGradient
      {...rest}
      colors={stops}
      {...POINTS[direction]}
      pointerEvents={fill ? "none" : rest.pointerEvents}
      style={[fill && StyleSheet.absoluteFill, style]}
    />
  );
});
