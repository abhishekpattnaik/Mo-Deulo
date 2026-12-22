import { useRouter } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { ROUTES } from "@/config";
import { AppText, Button, Screen, ScreenHeader } from "@/core/ui";
import { Composer } from "./components/Composer";
import { FeedEntry } from "./components/FeedSection";
import { useFeed } from "./data/feed";

/** The whole feed: a box to write a post, then everything from followed temples and devotees, newest first. */
export function FeedScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const items = useFeed();
  return (
    <Screen header={<ScreenHeader title={t("feed.screenTitle")} />} scrollProps={{ keyboardShouldPersistTaps: "handled" }}>
      <Composer />
      <Button label={t("feed.findPeople")} variant="secondary" onPress={() => router.navigate(ROUTES.people)} />
      {items.length === 0 ? <AppText tone="secondary">{t("feed.empty")}</AppText> : null}
      {items.map((item) => <FeedEntry key={item.id} item={item} />)}
    </Screen>
  );
}
