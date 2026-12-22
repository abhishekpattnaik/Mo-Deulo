import React from "react";
import { Image } from "react-native";
import { APP } from "@/config";

const EMBLEM = require("../../../assets/logo-emblem.png");
const FULL = require("../../../assets/logo-full.png");
const DEFAULT_SIZE = 48;

/**
 * Mo Deula brand mark. `emblem` is the wheel and conch alone; `full` adds the
 * wordmark and tagline. Brand artwork keeps its own colours: never lucky-tinted.
 */
export const Logo = React.memo(function Logo({ variant = "emblem", size = DEFAULT_SIZE }: { variant?: "emblem" | "full"; size?: number }) {
  return (
    <Image
      source={variant === "full" ? FULL : EMBLEM}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel={APP.accessibilityName}
    />
  );
});
