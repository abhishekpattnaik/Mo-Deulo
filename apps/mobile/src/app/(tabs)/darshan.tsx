import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { DarshanScreen } from "@/features/darshan";

export default function Route() {
  return (
    <FeatureGate feature="darshan">
      <DarshanScreen />
    </FeatureGate>
  );
}
