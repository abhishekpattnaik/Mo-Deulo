import { Redirect } from "expo-router";
import React from "react";
import { isFeatureEnabled, ROUTES, type FeatureKey } from "@/config";

/** Route guard: a switched-off feature's screens send the user home. */
export function FeatureGate({ feature, children }: { feature: FeatureKey; children: React.ReactNode }) {
  return isFeatureEnabled(feature) ? <>{children}</> : <Redirect href={ROUTES.today} />;
}
