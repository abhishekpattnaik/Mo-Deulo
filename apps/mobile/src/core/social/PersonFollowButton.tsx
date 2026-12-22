import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { AppText, Button } from "@/core/ui";
import { setFollowingPerson, useIsFollowingPerson } from "./state";

/** Follow or unfollow a devotee. */
export function PersonFollowButton({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const following = useIsFollowingPerson(userId);
  const [failed, setFailed] = useState(false);
  const toggle = async () => setFailed(!(await setFollowingPerson(userId, !following)));
  return (
    <>
      <Button label={t(following ? "social.following" : "social.follow")} variant={following ? "secondary" : "primary"} onPress={() => void toggle()} />
      {failed ? <AppText variant="caption" tone="error">{t("social.failed")}</AppText> : null}
    </>
  );
}
