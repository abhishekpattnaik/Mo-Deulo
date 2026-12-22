import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, PressableScale } from "@/core/ui";
import { setFollowingPerson, useIsFollowingPerson } from "./state";

const S = tokens.spacing;
const HEIGHT = 34;
const WIDE_HEIGHT = 42;
const MIN_WIDTH = 92;

/**
 * Follow or unfollow a devotee: a small pill for a row in a list, or `wide`
 * to fill a row of buttons on a profile. The change shows at once.
 */
export function FollowPill({ userId, wide }: { userId: string; wide?: boolean }) {
  const { t } = useTranslation();
  const { colors, accent } = useTheme();
  const following = useIsFollowingPerson(userId);
  const [failed, setFailed] = useState(false);
  const toggle = async () => setFailed(!(await setFollowingPerson(userId, !following)));
  return (
    <PressableScale
      onPress={() => void toggle()}
      accessibilityRole="button"
      accessibilityState={{ selected: following }}
      style={{
        minWidth: MIN_WIDTH, height: wide ? WIDE_HEIGHT : HEIGHT, flex: wide ? 1 : undefined, alignItems: "center", justifyContent: "center", paddingHorizontal: S.md,
        borderRadius: wide ? tokens.radius.button : tokens.radius.pill, borderWidth: 1,
        backgroundColor: following ? colors.bg_surface : accent.accent_primary,
        borderColor: failed ? colors.status_error : following ? colors.border_default : accent.accent_primary,
      }}
    >
      <AppText variant="label" tone={following ? "primary" : "onAccent"} numberOfLines={1}>{t(failed ? "post.retry" : following ? "social.following" : "social.follow")}</AppText>
    </PressableScale>
  );
}
