import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { BookIndexScreen } from "@/features/booking";

export default function Route() {
  return (
    <FeatureGate feature="booking">
      <BookIndexScreen />
    </FeatureGate>
  );
}
