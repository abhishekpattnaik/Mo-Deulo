import { useLocalSearchParams } from "expo-router";
import React from "react";
import { SEARCH_AT_PARAM, SEARCH_PARAM } from "@/config";
import { FeatureGate } from "@/core/FeatureGate";
import { SearchScreen } from "@/features/explore";

/** Search and Explore. A `q` parameter runs a search at once, e.g. a tapped #hashtag. */
export default function Route() {
  const params = useLocalSearchParams<Record<string, string>>();
  return <FeatureGate feature="explore"><SearchScreen query={params[SEARCH_PARAM]} askedAt={params[SEARCH_AT_PARAM]} /></FeatureGate>;
}
