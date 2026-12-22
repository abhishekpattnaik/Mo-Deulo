import { useLocalSearchParams } from "expo-router";
import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { PersonScreen } from "@/features/social";

export default function Route() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  return (
    <FeatureGate feature="social">
      <PersonScreen userId={userId} />
    </FeatureGate>
  );
}
