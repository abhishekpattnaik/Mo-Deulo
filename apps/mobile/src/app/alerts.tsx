import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { AlertsScreen } from "@/features/alerts";

export default function Route() {
  return (
    <FeatureGate feature="alerts">
      <AlertsScreen />
    </FeatureGate>
  );
}
