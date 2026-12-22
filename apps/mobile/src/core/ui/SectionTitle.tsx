import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "./AppText";
import { Gradient } from "./Gradient";

const BAR_WIDTH = 4;
const BAR_HEIGHT = 18;

/** Section heading with a small brand-gradient bar. */
export const SectionTitle = React.memo(function SectionTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.spacing.sm }}>
      <Gradient name="brand_hero" direction="vertical" style={{ width: BAR_WIDTH, height: BAR_HEIGHT, borderRadius: BAR_WIDTH / 2 }} />
      <AppText variant="title_md" style={{ flex: 1 }}>{title}</AppText>
      {right}
    </View>
  );
});
