import { useLocalSearchParams } from "expo-router";
import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { TemplePageScreen } from "@/features/temples";

export default function Route() {
  const { templeId } = useLocalSearchParams<{ templeId: string }>();
  return (
    <FeatureGate feature="temples">
      <TemplePageScreen templeId={templeId} />
    </FeatureGate>
  );
}
