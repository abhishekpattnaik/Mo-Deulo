import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { SettingsScreen } from "@/features/settings";
import { settingsLinks } from "@/registry";

export default function Route() {
  return (
    <FeatureGate feature="settings">
      <SettingsScreen links={settingsLinks} />
    </FeatureGate>
  );
}
