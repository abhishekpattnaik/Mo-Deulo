import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { FeedScreen } from "@/features/feed";

export default function Route() {
  return (
    <FeatureGate feature="feed">
      <FeedScreen />
    </FeatureGate>
  );
}
