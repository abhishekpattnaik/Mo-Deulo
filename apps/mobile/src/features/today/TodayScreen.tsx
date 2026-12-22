import { StatusBar } from "expo-status-bar";
import React, { type ComponentType } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import type { QuickAction } from "@/core/feature";
import { useTheme } from "@/core/theme/ThemeProvider";
import { FadeIn, Gradient, SectionTitle, useBottomSpace } from "@/core/ui";
import { Hero, HERO_OVERLAP } from "./components/Hero";
import { LuckyColourCard } from "./components/LuckyColourCard";
import { QuickActions } from "./components/QuickActions";
import { TempleCard } from "./components/TempleCard";

const S = tokens.spacing;

interface Props {
  /** Shortcut tiles contributed by enabled features. */
  quickActions: QuickAction[];
  /** Cards contributed by enabled features, already in display order. */
  widgets: ComponentType[];
}

/**
 * The home screen. It owns the hero, temple card and lucky colour card, and
 * renders whatever shortcuts and cards the app shell hands it. It knows
 * nothing about the features behind them.
 */
export function TodayScreen({ quickActions, widgets }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const bottomSpace = useBottomSpace();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      {/* Light status-bar text over the dark hero */}
      <StatusBar style="light" />
      <Gradient fill name="canvas" direction="vertical" />
      <ScrollView contentContainerStyle={{ paddingBottom: bottomSpace }}>
        <Hero />
        <View style={{ paddingHorizontal: S.md, gap: S.md, marginTop: -HERO_OVERLAP }}>
          <FadeIn index={0}><TempleCard /></FadeIn>
          <FadeIn index={1}><LuckyColourCard /></FadeIn>
          {quickActions.length > 0 && (
            <FadeIn index={2}>
              <View style={{ gap: S.sm }}>
                <SectionTitle title={t("today.explore")} />
                <QuickActions actions={quickActions} />
              </View>
            </FadeIn>
          )}
          {widgets.map((Widget, i) => (
            <FadeIn key={i} index={3 + i}><Widget /></FadeIn>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
