import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { MyPublicProfileScreen } from "@/features/social";

export default function Route() {
  return (
    <FeatureGate feature="social">
      <MyPublicProfileScreen />
    </FeatureGate>
  );
}
