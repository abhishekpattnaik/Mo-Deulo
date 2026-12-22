import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { FeatureGate } from "@/core/FeatureGate";
import { useTheme } from "@/core/theme/ThemeProvider";
import { Gradient, Segmented } from "@/core/ui";
import { PanjiScreen } from "@/features/panji";
import { segmentsFor } from "@/registry";

const PANJI = "panji";
const EXTRA = segmentsFor("panji");

/**
 * Panji, plus any tabs other features contribute (Rashifal, Kundli). With no
 * contributions this is the plain Panji screen, exactly as before.
 */
export default function Route() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { segment } = useLocalSearchParams<{ segment?: string }>();
  const [active, setActive] = useState(PANJI);
  // Another screen can open a specific tab, e.g. Today's "Your Day" card.
  useEffect(() => { if (segment && EXTRA.some((s) => s.key === segment)) setActive(segment); }, [segment]);

  const options = useMemo(
    () => [{ key: PANJI, label: t("tabs.panji") }, ...EXTRA.map((s) => ({ key: s.key, label: t(s.labelKey) }))],
    [t],
  );
  const Extra = EXTRA.find((s) => s.key === active)?.Component;

  if (EXTRA.length === 0) {
    return <FeatureGate feature="panji"><PanjiScreen /></FeatureGate>;
  }
  return (
    <FeatureGate feature="panji">
      <View style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
        <Gradient fill name="canvas" direction="vertical" />
        <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: tokens.spacing.md, paddingTop: tokens.spacing.sm }}>
            <Segmented options={options} value={active} onChange={setActive} />
          </View>
          {Extra ? <Extra /> : <PanjiScreen embedded />}
        </SafeAreaView>
      </View>
    </FeatureGate>
  );
}
