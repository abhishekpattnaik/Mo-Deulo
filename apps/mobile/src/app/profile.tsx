import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { ProfileScreen } from "@/features/profile";

export default function Route() {
  return (
    <FeatureGate feature="profile">
      <ProfileScreen />
    </FeatureGate>
  );
}
