import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { MOTION } from "@/config";
import { FeatureGate } from "@/core/FeatureGate";
import { useTheme } from "@/core/theme/ThemeProvider";
import { Gradient, Segmented } from "@/core/ui";
import { segmentsFor } from "@/registry";

const PAGES = segmentsFor("astrology");

/** The Astrology tab: a switch at the top and the page each feature contributes behind it. */
export default function Route() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { segment } = useLocalSearchParams<{ segment?: string }>();
  const [active, setActive] = useState(PAGES[0]?.key ?? "");
  // Another screen can open a specific page, e.g. the Rashifal card on Today.
  useEffect(() => { if (segment && PAGES.some((p) => p.key === segment)) setActive(segment); }, [segment]);

  const options = useMemo(() => PAGES.map((p) => ({ key: p.key, label: t(p.labelKey) })), [t]);
  const Page = PAGES.find((p) => p.key === active)?.Component;

  return (
    <FeatureGate feature="rashifal">
      <View style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
        <Gradient fill name="canvas" direction="vertical" />
        <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: tokens.spacing.md, paddingTop: tokens.spacing.sm }}>
            <Segmented options={options} value={active} onChange={setActive} />
          </View>
          {Page ? (
            <Animated.View key={active} entering={FadeIn.duration(MOTION.enterMs)} style={{ flex: 1 }}>
              <Page />
            </Animated.View>
          ) : null}
        </SafeAreaView>
      </View>
    </FeatureGate>
  );
}
