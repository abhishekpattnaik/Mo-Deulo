import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { SevaDetailsScreen } from "@/features/booking";

export default function Route() {
  return (
    <FeatureGate feature="booking">
      <SevaDetailsScreen />
    </FeatureGate>
  );
}
