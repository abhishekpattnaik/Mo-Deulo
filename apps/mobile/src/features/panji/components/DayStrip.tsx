import React, { useCallback, useEffect, useRef } from "react";
import { FlatList, View, useWindowDimensions } from "react-native";
import type { PanjiEntry } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { PANJI } from "@/config";
import { parseIsoDate, useDateFormat } from "@/core/format";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Gradient, PressableScale } from "@/core/ui";

const S = tokens.spacing;
const GAP = S.sm;
const STEP = PANJI.cellWidth + GAP;
const DOT = 5;
const R = tokens.radius.button;

interface CellProps { entry: PanjiEntry; index: number; selected: boolean; weekday: string; onSelect: (i: number) => void }

// Memoised: selecting a day re-renders two cells, not all thirty.
const DayCell = React.memo(function DayCell({ entry, index, selected, weekday, onSelect }: CellProps) {
  const { colors, accent } = useTheme();
  const date = parseIsoDate(entry.date);
  return (
    <PressableScale
      onPress={() => onSelect(index)}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        {
          width: PANJI.cellWidth, height: PANJI.cellHeight, borderRadius: R, borderWidth: 1,
          alignItems: "center", justifyContent: "center", gap: S.xxs,
          backgroundColor: selected ? accent.accent_primary : colors.bg_surface,
          borderColor: selected ? accent.accent_primary : colors.border_default,
        },
        selected && shadow("card"),
      ]}
    >
      {selected && <Gradient fill name="sheen" direction="vertical" style={{ borderRadius: R }} />}
      <AppText variant="caption" tone={selected ? "onAccent" : "muted"}>{weekday}</AppText>
      <AppText variant="title_md" tone={selected ? "onAccent" : "primary"}>{date.getDate()}</AppText>
      <View style={{
        width: DOT, height: DOT, borderRadius: DOT / 2,
        backgroundColor: entry.festivals.length === 0 ? colors.transparent
          : selected ? accent.on_accent_text : accent.accent_primary,
      }} />
    </PressableScale>
  );
});

/** Horizontal strip of days. The selected day keeps itself centred. */
export const DayStrip = React.memo(function DayStrip({ entries, index, onSelect }: { entries: PanjiEntry[]; index: number; onSelect: (i: number) => void }) {
  const { width } = useWindowDimensions();
  const { short } = useDateFormat();
  const ref = useRef<FlatList<PanjiEntry>>(null);

  useEffect(() => {
    // Computed by hand so the first and last days clamp to the edges.
    const offset = S.md + index * STEP - (width - PANJI.cellWidth) / 2;
    ref.current?.scrollToOffset({ offset: Math.max(0, offset), animated: true });
  }, [index, width]);

  const renderItem = useCallback(
    ({ item, index: i }: { item: PanjiEntry; index: number }) => (
      <DayCell entry={item} index={i} selected={i === index} weekday={short[parseIsoDate(item.date).getDay()]} onSelect={onSelect} />
    ),
    [index, onSelect, short],
  );

  return (
    <FlatList
      ref={ref}
      data={entries}
      horizontal
      keyExtractor={(e) => e.date}
      renderItem={renderItem}
      extraData={index}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: S.md, paddingVertical: S.xs, gap: GAP }}
      getItemLayout={(_, i) => ({ length: STEP, offset: S.md + STEP * i, index: i })}
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={5}
    />
  );
});
