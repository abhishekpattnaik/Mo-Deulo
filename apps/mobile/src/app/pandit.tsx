import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { PanditScreen } from "@/features/pandit";

export default function Route() {
  return (
    <FeatureGate feature="pandit">
      <PanditScreen />
    </FeatureGate>
  );
}
