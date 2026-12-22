import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { DARSHAN, ROUTES, SOCIAL } from "@/config";
import { useLocalized } from "@/core/catalog";
import { Avatar, useMyPublicProfile } from "@/core/social";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, LivePill, PressableScale } from "@/core/ui";
import { useFeedBar } from "../data/feed";

const S = tokens.spacing;
const WIDTH = SOCIAL.storySize + 14;
const PLUS = 22;

function Circle({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width: WIDTH, alignItems: "center", gap: S.xs }}>
      {children}
      <AppText variant="caption" tone="secondary" numberOfLines={1} style={{ maxWidth: WIDTH }}>{label}</AppText>
    </PressableScale>
  );
}

/**
 * The bar of circles above the feed: the devotee's own (to share something),
 * then the temples they follow, a temple that is live now first with a red
 * ring that opens its darshan, then devotees they follow who posted lately.
 */
export const StoriesBar = React.memo(function StoriesBar() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { colors, accent } = useTheme();
  const me = useMyPublicProfile();
  const { temples, people } = useFeedBar();
  const watch = (templeId: string) => router.navigate({ pathname: ROUTES.darshan, params: { [DARSHAN.templeParam]: templeId, [DARSHAN.openedAtParam]: String(Date.now()) } });
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: S.md, paddingVertical: S.sm, gap: S.sm }}>
      <Circle label={t("feed.yourStory")} onPress={() => router.navigate(me ? ROUTES.compose : ROUTES.myPublicProfile)}>
        <View>
          <Avatar name={me?.display_name ?? t("feed.yourStory")} url={me?.avatar_url} size={SOCIAL.storySize} ring="quiet" />
          <View style={{ position: "absolute", right: 0, bottom: 0, width: PLUS, height: PLUS, borderRadius: PLUS / 2, alignItems: "center", justifyContent: "center", backgroundColor: accent.accent_primary, borderWidth: 2, borderColor: colors.bg_canvas }}>
            <Ionicons name="add" size={PLUS - 6} color={accent.on_accent_text} />
          </View>
        </View>
      </Circle>
      {temples.map((temple) => (
        <Circle key={temple.id} label={loc(temple.name)} onPress={() => (temple.live ? watch(temple.id) : router.navigate({ pathname: ROUTES.templePage, params: { templeId: temple.id } }))}>
          <View style={{ alignItems: "center" }}>
            <Avatar name={loc(temple.name)} url={temple.image_url} size={SOCIAL.storySize} ring={temple.live ? "live" : "story"} />
            {temple.live ? <View style={{ position: "absolute", bottom: -S.xs }}><LivePill small /></View> : null}
          </View>
        </Circle>
      ))}
      {people.map((person) => (
        <Circle key={person.id} label={person.display_name} onPress={() => router.navigate({ pathname: ROUTES.person, params: { userId: person.id } })}>
          <Avatar name={person.display_name} url={person.avatar_url} size={SOCIAL.storySize} ring="story" />
        </Circle>
      ))}
    </ScrollView>
  );
});
