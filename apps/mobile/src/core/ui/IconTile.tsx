import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { View } from "react-native";
import { tokens, type GradientName } from "@modeula/ui-tokens";
import type { IconName } from "@/core/feature";
import { Gradient } from "./Gradient";

const DEFAULT_SIZE = 44;
const ICON_RATIO = 0.5;

/** A rounded square with a named gradient and a white icon. */
export const IconTile = React.memo(function IconTile({ icon, gradient, size = DEFAULT_SIZE }: { icon: IconName; gradient: GradientName; size?: number }) {
  const r = tokens.radius.control;
  return (
    <View style={{ width: size, height: size, borderRadius: r, alignItems: "center", justifyContent: "center" }}>
      <Gradient fill name={gradient} style={{ borderRadius: r }} />
      <Ionicons name={icon} size={size * ICON_RATIO} color={tokens.colors.on_dark} />
    </View>
  );
});
