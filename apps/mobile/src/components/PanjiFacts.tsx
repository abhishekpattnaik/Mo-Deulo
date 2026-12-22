import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { PanjiEntry } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "./AppText";
import { useLocalized } from "./useLocalized";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ width: "50%", paddingVertical: tokens.spacing.xs, paddingRight: tokens.spacing.sm }}>
      <AppText variant="caption" tone="muted">{label}</AppText>
      <AppText variant="title_md">{value}</AppText>
    </View>
  );
}

/** Tithi / paksha / nakshatra / yoga / sunrise / sunset grid, shared by Today and Panji. */
export function PanjiFacts({ panji }: { panji: PanjiEntry }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      <Fact label={t("panji.tithi")} value={loc(panji.tithi)} />
      <Fact label={t("panji.paksha")} value={loc(panji.paksha)} />
      <Fact label={t("panji.nakshatra")} value={loc(panji.nakshatra)} />
      <Fact label={t("panji.yoga")} value={loc(panji.yoga)} />
      <Fact label={t("today.sunrise")} value={panji.sunrise} />
      <Fact label={t("today.sunset")} value={panji.sunset} />
    </View>
  );
}
