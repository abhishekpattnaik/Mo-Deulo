import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { PostViewerScreen } from "@/features/feed";

/** A list of posts opened from a grid, starting at the one that was tapped. */
export default function Route() {
  return <FeatureGate feature="feed"><PostViewerScreen /></FeatureGate>;
}
