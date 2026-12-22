import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { TempleScreen } from "@/features/temple";

export default function Route() {
  return (
    <FeatureGate feature="temple">
      <TempleScreen />
    </FeatureGate>
  );
}
