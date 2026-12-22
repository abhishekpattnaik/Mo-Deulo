import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { TemplesScreen } from "@/features/temples";

export default function Route() {
  return (
    <FeatureGate feature="temples">
      <TemplesScreen />
    </FeatureGate>
  );
}
