import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { ComposeScreen } from "@/features/feed";

export default function Route() {
  return <FeatureGate feature="feed"><ComposeScreen /></FeatureGate>;
}
