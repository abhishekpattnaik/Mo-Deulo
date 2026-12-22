import { useLocalSearchParams } from "expo-router";
import React from "react";
import { FeatureGate } from "@/core/FeatureGate";
import { PostViewerScreen } from "@/features/feed";

/** One post by its id: from a copied link, or from an item of activity. */
export default function Route() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  return <FeatureGate feature="feed"><PostViewerScreen postId={postId} /></FeatureGate>;
}
