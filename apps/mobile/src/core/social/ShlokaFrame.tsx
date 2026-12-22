import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import type { IconName } from "@/core/feature";
import { AppText, Gradient, Mandala } from "@/core/ui";

const S = tokens.spacing;
const C = tokens.colors;
const I = tokens.illustration;
const INSET = S.sm;
const CORNER = 150;
const ORNAMENT = 18;

interface Props {
  /** A small line above the text, e.g. "Shloka of the day" or "Festival". */
  eyebrow?: string;
  icon?: IconName;
  /** The verse or the main line, set large. */
  verse?: string;
  /** Its meaning, or the rest of the text. */
  text?: string;
  /** Where the verse is from, or a date. */
  source?: string;
  /** Square, to sit where a picture would. */
  square?: boolean;
}

/**
 * A framed card for words: a shloka, a mantra, a festival note, or a post
 * with no picture. Cream paper, a gold double rule and a faint mandala in two
 * corners. The colours are fixed; nothing here takes the lucky tint.
 */
export const ShlokaFrame = React.memo(function ShlokaFrame({ eyebrow, icon = "flower-outline", verse, text, source, square }: Props) {
  return (
    <View style={{ aspectRatio: square ? 1 : undefined, overflow: "hidden", backgroundColor: C.bg_surface }}>
      <Gradient fill name="shloka_frame" />
      <Mandala size={CORNER} onDark={false} style={{ position: "absolute", top: -CORNER / 3, right: -CORNER / 3 }} />
      <Mandala size={CORNER} onDark={false} style={{ position: "absolute", bottom: -CORNER / 3, left: -CORNER / 3 }} />
      <View style={{ flex: square ? 1 : undefined, margin: INSET, borderWidth: 1.5, borderColor: I.gold, borderRadius: tokens.radius.control, padding: S.xxs + 1 }}>
        <View style={{ flex: square ? 1 : undefined, borderWidth: 1, borderColor: I.gold_light, borderRadius: tokens.radius.control - 3, paddingHorizontal: S.md, paddingVertical: S.lg, alignItems: "center", justifyContent: "center", gap: S.sm }}>
          <Ionicons name={icon} size={ORNAMENT} color={I.gold} />
          {eyebrow ? <AppText variant="caption" style={{ color: I.brass_dark, textAlign: "center", letterSpacing: 0.6 }}>{eyebrow.toUpperCase()}</AppText> : null}
          {verse ? <AppText variant="title_md" script="hi" style={{ textAlign: "center", color: tokens.library.ink }}>{verse}</AppText> : null}
          {text ? <AppText tone="secondary" style={{ textAlign: "center" }} numberOfLines={square ? 6 : undefined}>{text}</AppText> : null}
          {source ? <AppText variant="caption" style={{ color: I.brass_dark, textAlign: "center" }}>— {source}</AppText> : null}
        </View>
      </View>
    </View>
  );
});
