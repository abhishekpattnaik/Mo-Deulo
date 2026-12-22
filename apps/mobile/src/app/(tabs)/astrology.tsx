import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { ASTRO_PAGES, MOTION, SEGMENT_PARAM } from "@/config";
import { FeatureGate } from "@/core/FeatureGate";
import { useTheme } from "@/core/theme/ThemeProvider";
import { Gradient, HeaderBar, PillTabs } from "@/core/ui";
import { segmentsFor } from "@/registry";

// Features contribute the pages; config fixes their order.
const order = (key: string) => { const at = (ASTRO_PAGES as readonly string[]).indexOf(key); return at < 0 ? ASTRO_PAGES.length : at; };
const PAGES = segmentsFor("astrology").sort((a, b) => order(a.key) - order(b.key));

/** The Astrology tab: pill tabs at the top and the page each feature contributes behind them. */
export default function Route() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const params = useLocalSearchParams<Record<string, string>>();
  const segment = params[SEGMENT_PARAM];
  const [active, setActive] = useState(PAGES[0]?.key ?? "");
  // Another screen can open a specific page, e.g. the Panji card on the Dashboard.
  useEffect(() => { if (segment && PAGES.some((p) => p.key === segment)) setActive(segment); }, [segment]);

  const options = useMemo(() => PAGES.map((p) => ({ key: p.key, label: t(p.labelKey) })), [t]);
  const Page = PAGES.find((p) => p.key === active)?.Component;

  return (
    <FeatureGate feature="rashifal">
      <View style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
        <Gradient fill name="canvas" direction="vertical" />
        <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
          <HeaderBar title={t("tabs.astrology")} />
          <View style={{ paddingBottom: tokens.spacing.sm }}>
            <PillTabs options={options} value={active} onChange={setActive} />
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
