import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { BookingDetailsScreen } from "@/features/booking";

export default function Route() {
  return (
    <FeatureGate feature="booking">
      <BookingDetailsScreen />
    </FeatureGate>
  );
}
