import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { CheckoutScreen } from "@/features/booking";

export default function Route() {
  return (
    <FeatureGate feature="booking">
      <CheckoutScreen />
    </FeatureGate>
  );
}
