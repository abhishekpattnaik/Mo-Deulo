import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { ReaderScreen } from "@/features/library";

export default function Route() {
  return (
    <FeatureGate feature="library">
      <ReaderScreen />
    </FeatureGate>
  );
}
