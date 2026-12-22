import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { PanjiScreen } from "@/features/panji";

export default function Route() {
  return (
    <FeatureGate feature="panji">
      <PanjiScreen />
    </FeatureGate>
  );
}
