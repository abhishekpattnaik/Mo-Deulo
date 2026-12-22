import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { setFollowing, useIsFollowing } from "@/core/catalog";
import { AppText, Button } from "@/core/ui";

/** Follow or unfollow a temple. The change shows at once and is undone if the server could not be told. */
export function FollowButton({ templeId }: { templeId: string }) {
  const { t } = useTranslation();
  const following = useIsFollowing(templeId);
  const [failed, setFailed] = useState(false);
  const toggle = async () => setFailed(!(await setFollowing(templeId, !following)));
  return (
    <>
      <Button label={t(following ? "temples.following" : "temples.follow")} variant={following ? "secondary" : "primary"} onPress={() => void toggle()} />
      {failed ? <AppText variant="caption" tone="error">{t("temples.followFailed")}</AppText> : null}
    </>
  );
}
