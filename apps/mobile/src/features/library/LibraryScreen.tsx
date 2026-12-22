import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { useLocalized } from "@/core/catalog";
import { AppText, Card, Chip, IconTile, MockBadge, PressableScale, Screen, ScreenHeader } from "@/core/ui";
import { useReading } from "./data/reading";
import { works } from "./data/works";

const S = tokens.spacing;

export function LibraryScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { bookmarks } = useReading();
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const list = onlyBookmarked ? works.filter((w) => bookmarks.includes(w.id)) : works;

  return (
    <Screen header={<ScreenHeader title={t("library.title")} right={<MockBadge />} />}>
      <AppText variant="caption" tone="secondary">{t("library.intro")}</AppText>
      <View style={{ flexDirection: "row", gap: S.sm }}>
        <Chip label={t("library.all")} selected={!onlyBookmarked} onPress={() => setOnlyBookmarked(false)} />
        <Chip label={`${t("library.bookmarks")} (${bookmarks.length})`} selected={onlyBookmarked} onPress={() => setOnlyBookmarked(true)} />
      </View>
      {list.map((w) => (
        <PressableScale key={w.id} onPress={() => router.push({ pathname: ROUTES.libraryWork, params: { workId: w.id } })} accessibilityRole="button">
          <Card style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
            <IconTile icon={w.icon} gradient="feature_library" />
            <AppText variant="title_md" style={{ flex: 1 }}>{loc(w.title)}</AppText>
            {bookmarks.includes(w.id) && <Ionicons name="bookmark" size={S.md + S.xxs} color={tokens.brand.gold} />}
            <Ionicons name="chevron-forward" size={S.md + S.xs} color={tokens.colors.text_muted} />
          </Card>
        </PressableScale>
      ))}
    </Screen>
  );
}
