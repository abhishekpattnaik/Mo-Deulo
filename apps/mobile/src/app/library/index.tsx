import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { LibraryScreen } from "@/features/library";

export default function Route() {
  return (
    <FeatureGate feature="library">
      <LibraryScreen />
    </FeatureGate>
  );
}
