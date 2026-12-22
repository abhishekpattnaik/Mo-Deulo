import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { SOCIAL } from "@/config";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Gradient } from "@/core/ui";

const C = tokens.colors;

interface Props {
  name: string;
  url?: string;
  size?: number;
  /** A coloured ring around the picture: `story` for someone with something new, `live` for a temple that is live now. */
  ring?: "story" | "live" | "quiet";
}

/** A devotee's or temple's picture, or their initial on a soft disc when they have none. */
export const Avatar = React.memo(function Avatar({ name, url, size = SOCIAL.avatarSize, ring }: Props) {
  const { colors, accent } = useTheme();
  const round = { width: size, height: size, borderRadius: size / 2 };
  const face = url
    ? <Image source={{ uri: url }} accessibilityLabel={name} style={[round, { backgroundColor: colors.bg_subtle }]} />
    : (
      <View style={[round, { alignItems: "center", justifyContent: "center", backgroundColor: accent.accent_soft_bg }]}>
        <AppText variant={size > SOCIAL.avatarSize ? "title_lg" : "title_md"} tone="accent">{name.trim().charAt(0).toUpperCase()}</AppText>
      </View>
    );
  if (!ring) return face;
  // The ring is a gradient disc behind a canvas-coloured gap, so no border width is animated or tinted.
  const outer = size + (SOCIAL.storyRing + 2) * 2;
  return (
    <View style={{ width: outer, height: outer, borderRadius: outer / 2, alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: colors.border_default }}>
      {ring === "quiet" ? null : <Gradient fill name={ring === "live" ? "live_ring" : "story_ring"} />}
      <View style={{ width: size + 4, height: size + 4, borderRadius: (size + 4) / 2, backgroundColor: colors.bg_canvas, alignItems: "center", justifyContent: "center" }}>
        {face}
      </View>
    </View>
  );
});

const BADGE = 15;
/** The saffron tick carried by temples, the platform and checked pandits. A fixed colour, never the lucky accent. */
export const VerifiedBadge = React.memo(function VerifiedBadge({ size = BADGE }: { size?: number }) {
  return <Ionicons name="checkmark-circle" size={size} color={C.verified} accessibilityLabel="verified" />;
});
