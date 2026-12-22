import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { Temple } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { cityById, setFollowing, useIsFollowing, useLocalized } from "@/core/catalog";
import { tap } from "@/core/haptics";
import { Avatar, VerifiedBadge } from "@/core/social";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, PressableScale } from "@/core/ui";

const S = tokens.spacing;
const HEIGHT = 34;
const MIN_WIDTH = 92;

/** One temple in a list: its picture, name and city, with a Follow pill. Tapping opens the temple's page. */
export const TempleRow = React.memo(function TempleRow({ temple }: { temple: Temple }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { colors, accent } = useTheme();
  const following = useIsFollowing(temple.id);
  const city = cityById(temple.city_id);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm, paddingVertical: S.sm }}>
      <PressableScale
        onPress={() => router.navigate({ pathname: ROUTES.templePage, params: { templeId: temple.id } })}
        accessibilityRole="button" accessibilityLabel={loc(temple.name)} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: S.sm }}
      >
        <Avatar name={loc(temple.name)} url={temple.cover_url} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.xs }}>
            <AppText variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>{loc(temple.name)}</AppText>
            <VerifiedBadge />
          </View>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {[city ? loc(city.name) : null, typeof temple.follower_count === "number" ? t("explore.followers", { count: temple.follower_count }) : null].filter(Boolean).join(" · ")}
          </AppText>
        </View>
      </PressableScale>
      <PressableScale
        onPress={() => { tap(); void setFollowing(temple.id, !following); }}
        accessibilityRole="button" accessibilityState={{ selected: following }}
        style={{ minWidth: MIN_WIDTH, height: HEIGHT, alignItems: "center", justifyContent: "center", paddingHorizontal: S.md, borderRadius: tokens.radius.pill, borderWidth: 1, backgroundColor: following ? colors.bg_surface : accent.accent_primary, borderColor: following ? colors.border_default : accent.accent_primary }}
      >
        <AppText variant="label" tone={following ? "primary" : "onAccent"}>{t(following ? "explore.following" : "explore.follow")}</AppText>
      </PressableScale>
    </View>
  );
});
