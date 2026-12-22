import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { DEFAULTS, ROUTES } from "@/config";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { Card, MockBadge, PressableScale, SectionTitle } from "@/core/ui";
import { getPanjiEntry, usePanjiData } from "../data/api";
import { PanjiFacts, PanjiFestivals } from "./PanjiFacts";

/** Today's Panji at a glance. Tapping it opens the full Panji. */
export const PanjiTodayWidget = React.memo(function PanjiTodayWidget() {
  const { t } = useTranslation();
  const router = useRouter();
  const { cityId } = usePrefs();
  const data = usePanjiData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const panji = useMemo(() => getPanjiEntry(new Date(), cityId ?? DEFAULTS.cityId), [cityId, data]);
  if (!panji) return null;
  return (
    <PressableScale onPress={() => router.navigate(ROUTES.panji)} accessibilityRole="button">
      <Card variant="warm" style={{ gap: tokens.spacing.sm }}>
        <SectionTitle title={t("panji.todayTitle")} right={panji.mock?.is_mock ? <MockBadge /> : undefined} />
        <PanjiFacts panji={panji} />
        <PanjiFestivals panji={panji} />
      </Card>
    </PressableScale>
  );
});
