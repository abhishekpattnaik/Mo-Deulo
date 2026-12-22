import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { PanjiEntry } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { useLocalized } from "@/core/catalog";
import { kathaLinks, observanceKey } from "@/core/contracts";
import { useStore } from "@/core/data";
import { AppText, PressableScale } from "@/core/ui";

const Fact = React.memo(function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ width: "50%", paddingVertical: tokens.spacing.xs, paddingRight: tokens.spacing.sm }}>
      <AppText variant="caption" tone="muted">{label}</AppText>
      <AppText variant="title_md">{value}</AppText>
    </View>
  );
});

/** Tithi, paksha, nakshatra, yoga, sunrise and sunset in a two-column grid. */
export const PanjiFacts = React.memo(function PanjiFacts({ panji }: { panji: PanjiEntry }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      <Fact label={t("panji.tithi")} value={loc(panji.tithi)} />
      <Fact label={t("panji.paksha")} value={loc(panji.paksha)} />
      <Fact label={t("panji.nakshatra")} value={loc(panji.nakshatra)} />
      <Fact label={t("panji.yoga")} value={loc(panji.yoga)} />
      <Fact label={t("panji.sunrise")} value={panji.sunrise} />
      <Fact label={t("panji.sunset")} value={panji.sunset} />
    </View>
  );
});

/** The day's festivals, or a "none today" line. */
export const PanjiFestivals = React.memo(function PanjiFestivals({ panji }: { panji: PanjiEntry }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const links = useStore(kathaLinks);
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: tokens.colors.border_default, paddingTop: tokens.spacing.sm, gap: tokens.spacing.xs }}>
      <AppText variant="caption" tone="muted">{t("panji.festivals")}</AppText>
      {panji.festivals.length === 0
        ? <AppText tone="secondary">{t("panji.noFestival")}</AppText>
        : panji.festivals.map((f) => {
            // Shown only when the Library has a Vrat Katha for this observance.
            const workId = links[observanceKey(f.id)];
            return (
              <View key={f.id} style={{ flexDirection: "row", alignItems: "center", gap: tokens.spacing.sm }}>
                <AppText style={{ flex: 1 }}>{loc(f.name)}</AppText>
                {workId && (
                  <PressableScale onPress={() => router.push({ pathname: ROUTES.libraryWork, params: { workId } })} accessibilityRole="link" hitSlop={8}>
                    <AppText variant="caption" tone="accent">{t("panji.readKatha")}</AppText>
                  </PressableScale>
                )}
              </View>
            );
          })}
    </View>
  );
});
