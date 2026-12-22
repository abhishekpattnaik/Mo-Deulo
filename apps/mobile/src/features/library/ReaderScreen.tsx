import { useLocalSearchParams } from "expo-router";
import React from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { LIBRARY } from "@/config";
import { useLocalized } from "@/core/catalog";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { fontFamily } from "@/core/theme/typography";
import { AppText, IconButton, Screen, ScreenHeader } from "@/core/ui";
import { useReading } from "./data/reading";
import { workById } from "./data/works";

const S = tokens.spacing;
const PAPER = tokens.library;

/** The reader: original passage, its meaning in the devotee's language, text size and a bookmark. */
export function ReaderScreen() {
  const { workId } = useLocalSearchParams<{ workId: string }>();
  const { t } = useTranslation();
  const loc = useLocalized();
  const { locale } = usePrefs();
  const { fontSize, canShrink, canGrow, resize, bookmarks, toggleBookmark } = useReading();
  const work = workById(workId);
  const lineHeight = Math.round(fontSize * LIBRARY.lineHeightFactor);

  if (!work) {
    return (
      <Screen header={<ScreenHeader title={t("library.title")} />}>
        <AppText tone="secondary">{t("library.notFound")}</AppText>
      </Screen>
    );
  }
  const saved = bookmarks.includes(work.id);

  return (
    <Screen header={<ScreenHeader title={loc(work.title)} />}>
      <View style={{ flexDirection: "row", gap: S.sm, justifyContent: "flex-end" }}>
        <IconButton icon="remove" label={t("library.smaller")} onPress={() => canShrink && resize(-1)} />
        <IconButton icon="add" label={t("library.larger")} onPress={() => canGrow && resize(1)} />
        <IconButton icon={saved ? "bookmark" : "bookmark-outline"} label={t(saved ? "library.bookmarked" : "library.bookmark")} onPress={() => toggleBookmark(work.id)} active={saved} />
      </View>

      {work.sections.map((section) => (
        <View key={section.id} style={{
          backgroundColor: PAPER.paper, borderRadius: tokens.radius.card, borderWidth: 1, borderColor: tokens.colors.border_default,
          padding: S.md, gap: S.sm,
        }}>
          <AppText variant="caption" tone="muted">{loc(section.title)}</AppText>
          {!section.original && !loc(section.meaning) && <AppText tone="secondary">{t("library.placeholder")}</AppText>}
          {!!section.original && (
            // Original passages are in Devanagari, whatever the app language.
            <Text style={{ fontFamily: fontFamily("hi", "600"), fontSize, lineHeight, color: PAPER.ink }}>{section.original}</Text>
          )}
          {!!loc(section.meaning) && (
            <>
              {!!section.original && <AppText variant="caption" tone="muted">{t("library.meaning")}</AppText>}
              <Text style={{ fontFamily: fontFamily(locale, "400"), fontSize: fontSize - 2, lineHeight, color: PAPER.ink }}>{loc(section.meaning)}</Text>
            </>
          )}
        </View>
      ))}
    </Screen>
  );
}
