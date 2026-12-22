import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "./AppText";

export function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: tokens.spacing.md }}>
      <AppText tone="secondary" style={{ flexShrink: 0 }}>{label}</AppText>
      <AppText variant={strong ? "price" : "body"} style={{ flex: 1, textAlign: "right" }}>{value}</AppText>
    </View>
  );
}
