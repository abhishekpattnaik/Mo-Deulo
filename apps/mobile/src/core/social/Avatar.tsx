import React from "react";
import { Image, View } from "react-native";
import { SOCIAL } from "@/config";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText } from "@/core/ui";

/** A devotee's picture, or their initial on a soft disc when they have none. */
export const Avatar = React.memo(function Avatar({ name, url, size = SOCIAL.avatarSize }: { name: string; url?: string; size?: number }) {
  const { colors, accent } = useTheme();
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (url) return <Image source={{ uri: url }} accessibilityLabel={name} style={[round, { backgroundColor: colors.bg_subtle }]} />;
  return (
    <View style={[round, { alignItems: "center", justifyContent: "center", backgroundColor: accent.accent_soft_bg }]}>
      <AppText variant={size > SOCIAL.avatarSize ? "title_lg" : "title_md"} tone="accent">{name.trim().charAt(0).toUpperCase()}</AppText>
    </View>
  );
});
