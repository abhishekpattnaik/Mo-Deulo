import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { MyProfileScreen } from "@/features/social";
import { segmentsFor } from "@/registry";

const EXTRA = segmentsFor("profile");

/** The Profile tab: the devotee's own public page, with any tabs other features add (My Bookings). */
export default function Route() {
  return <FeatureGate feature="social"><MyProfileScreen extraTabs={EXTRA} /></FeatureGate>;
}
