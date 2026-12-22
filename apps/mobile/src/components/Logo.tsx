import React from "react";
import { Image } from "react-native";

const EMBLEM = require("../../assets/logo-emblem.png");
const FULL = require("../../assets/logo-full.png");

/**
 * Mo Deula brand mark. `emblem` is the wheel and conch alone; `full` adds the
 * wordmark and tagline. Brand artwork keeps its own colours: never lucky-tinted.
 */
export function Logo({ variant = "emblem", size = 48 }: { variant?: "emblem" | "full"; size?: number }) {
  return (
    <Image
      source={variant === "full" ? FULL : EMBLEM}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="Mo Deula"
    />
  );
}
