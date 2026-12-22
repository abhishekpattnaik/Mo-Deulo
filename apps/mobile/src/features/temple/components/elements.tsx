import { Circle, Group, Path, RoundedRect } from "@shopify/react-native-skia";
import React from "react";
import { tokens } from "@modeula/ui-tokens";
import { TEMPLE_CANVAS } from "@/config";

const I = tokens.illustration;

export const ELEMENT_KINDS = ["idol", "diya", "garland", "bell", "kalash", "flag"] as const;
export type ElementKind = (typeof ELEMENT_KINDS)[number];

/** Each element is drawn in a square box of this size, centred on the origin. */
export const ELEMENT_SIZE = TEMPLE_CANVAS.elementSize;

const GARLAND_COLOURS = [I.marigold, I.vermilion, I.yellow];
const GARLAND = Array.from({ length: 11 }, (_, i) => {
  const t = i / 10;
  return { x: -40 + 80 * t, y: -22 + 52 * Math.sin(Math.PI * t), color: GARLAND_COLOURS[i % GARLAND_COLOURS.length] };
});

/**
 * Bundled placeholder artwork (Skia vectors). Colours are fixed: decorations
 * are never tinted by the lucky colour. Replace with real illustrations later.
 */
export const ElementArt = React.memo(function ElementArt({ kind }: { kind: ElementKind }) {
  switch (kind) {
    case "idol":
      return (
        <Group>
          <Path path="M -34 44 L -34 -8 A 34 34 0 0 1 34 -8 L 34 44 Z" color={I.gold_light} />
          <Path path="M -26 44 L -26 -6 A 26 26 0 0 1 26 -6 L 26 44 Z" color={I.cream} />
          <Path path="M -20 36 C -22 14 -12 4 0 4 C 12 4 22 14 20 36 Z" color={I.maroon} />
          <Circle cx={0} cy={-8} r={10} color={I.maroon} />
          <Path path="M -8 -16 L 0 -32 L 8 -16 Z" color={I.gold} />
          <RoundedRect x={-32} y={36} width={64} height={11} r={3} color={I.pedestal} />
        </Group>
      );
    case "diya":
      return (
        <Group>
          <Path path="M 0 -42 C 15 -24 13 -6 0 0 C -13 -6 -15 -24 0 -42 Z" color={I.flame} />
          <Path path="M 0 -27 C 6 -17 5 -7 0 -4 C -5 -7 -6 -17 0 -27 Z" color={I.flame_core} />
          <Path path="M -34 8 Q 0 46 34 8 Z" color={I.terracotta} />
          <RoundedRect x={-37} y={3} width={74} height={8} r={4} color={I.terracotta_dark} />
        </Group>
      );
    case "garland":
      return (
        <Group>
          <Path path="M -40 -22 Q 0 62 40 -22" color={I.leaf} style="stroke" strokeWidth={2} />
          {GARLAND.map((g, i) => <Circle key={i} cx={g.x} cy={g.y} r={7.5} color={g.color} />)}
        </Group>
      );
    case "bell":
      return (
        <Group>
          <Circle cx={0} cy={-38} r={6} color={I.brass_dark} style="stroke" strokeWidth={4} />
          <Path path="M -6 -32 C -24 -28 -26 0 -34 22 L 34 22 C 26 0 24 -28 6 -32 Z" color={I.brass} />
          <Path path="M -2 -28 C -14 -22 -16 0 -20 18 L -10 18 C -8 0 -6 -18 -2 -28 Z" color={I.brass_light} />
          <RoundedRect x={-38} y={20} width={76} height={8} r={4} color={I.brass_dark} />
          <Circle cx={0} cy={36} r={7} color={I.brass_shadow} />
        </Group>
      );
    case "kalash":
      return (
        <Group>
          <Path path="M -8 -12 C -30 -18 -34 -32 -28 -40 C -16 -34 -8 -24 -6 -12 Z" color={I.leaf} />
          <Path path="M 8 -12 C 30 -18 34 -32 28 -40 C 16 -34 8 -24 6 -12 Z" color={I.leaf} />
          <Circle cx={0} cy={-26} r={14} color={I.coconut} />
          <Path path="M -3 -38 L 0 -48 L 3 -38 Z" color={I.coconut} />
          <Path path="M -22 -4 C -40 8 -36 40 -16 44 L 16 44 C 36 40 40 8 22 -4 Z" color={I.copper} />
          <RoundedRect x={-18} y={-12} width={36} height={10} r={3} color={I.copper_dark} />
          <Path path="M -30 18 Q 0 28 30 18" color={I.gold_light} style="stroke" strokeWidth={3} />
        </Group>
      );
    case "flag":
      return (
        <Group>
          <RoundedRect x={-30} y={-46} width={5} height={92} r={2.5} color={I.wood} />
          <Path path="M -25 -44 L 38 -27 L -25 -10 Z" color={I.vermilion} />
          <Path path="M -25 -36 L 12 -27 L -25 -18 Z" color={I.yellow} />
          <RoundedRect x={-41} y={42} width={27} height={6} r={3} color={I.wood} />
        </Group>
      );
  }
});
