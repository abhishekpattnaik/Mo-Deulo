import { useLocalSearchParams } from "expo-router";
import React from "react";
import { DARSHAN } from "@/config";
import { FeatureGate } from "@/core/FeatureGate";
import { DarshanScreen } from "@/features/darshan";

/** Darshan. A `temple` parameter opens it on that temple, e.g. from a feed post or an alert. */
export default function Route() {
  const params = useLocalSearchParams<Record<string, string>>();
  return (
    <FeatureGate feature="darshan">
      <DarshanScreen openTemple={params[DARSHAN.templeParam]} openedAt={params[DARSHAN.openedAtParam]} />
    </FeatureGate>
  );
}
