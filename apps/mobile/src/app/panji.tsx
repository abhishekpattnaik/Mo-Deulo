import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { PanjiScreen } from "@/features/panji";

/** The Panji on its own screen. It is also a page of the Astrology tab. */
export default function Route() {
  return <FeatureGate feature="panji"><PanjiScreen /></FeatureGate>;
}
