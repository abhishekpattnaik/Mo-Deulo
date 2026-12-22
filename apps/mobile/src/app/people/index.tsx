import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { PeopleScreen } from "@/features/social";

export default function Route() {
  return (
    <FeatureGate feature="social">
      <PeopleScreen />
    </FeatureGate>
  );
}
