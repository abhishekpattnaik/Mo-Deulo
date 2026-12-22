import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { SettingsScreen } from "@/features/settings";

export default function Route() {
  return (
    <FeatureGate feature="settings">
      <SettingsScreen />
    </FeatureGate>
  );
}
