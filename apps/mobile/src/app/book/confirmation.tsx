import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { ConfirmationScreen } from "@/features/booking";

export default function Route() {
  return (
    <FeatureGate feature="booking">
      <ConfirmationScreen />
    </FeatureGate>
  );
}
