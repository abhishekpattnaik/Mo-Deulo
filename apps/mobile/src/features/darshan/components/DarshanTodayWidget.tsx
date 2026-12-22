import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { DARSHAN, ROUTES } from "@/config";
import { cityById, setFollowing, TempleArt, templeById, templeForCity, useFollowedTemples, useLocalized, useTemples } from "@/core/catalog";
import { formatTime } from "@/core/format";
import { tap } from "@/core/haptics";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { shadow } from "@/core/theme/shadow";
import { AppText, Gradient, LivePill, Mandala, PressableScale } from "@/core/ui";
import { getFeaturedDarshan, useDarshanData } from "../data/api";
import { DarshanBadge } from "./DarshanBadge";

const S = tokens.spacing;
const C = tokens.colors;
const R = tokens.radius.card;
const PLAY = 64;
const ART = 96;
const WATERMARK = 220;
const PILL_RISE = 11;

/**
 * The darshan to watch today, as the Dashboard's hero: a dark card with a
 * 16:9 picture and a play button. It shows a temple the devotee follows that
 * is live now, if there is one, and otherwise the temple of their city.
 *
 * The picture is a still; tapping it opens Darshan, where the official
 * YouTube player is. Nothing plays here. Fixed colours: never the lucky tint.
 */
export const DarshanTodayWidget = React.memo(function DarshanTodayWidget() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { cityId } = usePrefs();
  useDarshanData(); // re-render when server data arrives
  useTemples();
  const followed = useFollowedTemples();
  const liveTemple = followed.find((id) => getFeaturedDarshan(id)?.state === "live");
  const temple = templeById(liveTemple) ?? templeForCity(cityId);
  const darshan = getFeaturedDarshan(temple.id);
  if (!darshan) return null;

  const following = followed.includes(temple.id);
  const live = darshan.state === "live";
  const city = cityById(temple.city_id);
  const still = darshan.youtube_video_id ? DARSHAN.thumbnailUrl(darshan.youtube_video_id) : temple.cover_url;
  const open = () => router.navigate({ pathname: ROUTES.darshan, params: { [DARSHAN.templeParam]: temple.id, [DARSHAN.openedAtParam]: String(Date.now()) } });

  return (
    <View style={[{ borderRadius: R, backgroundColor: C.surface_dark }, shadow("raised")]}>
      <View style={{ borderRadius: R, overflow: "hidden", padding: S.md, gap: S.sm }}>
        <Gradient fill name="darshan_hero" />
        <Mandala size={WATERMARK} style={{ position: "absolute", top: -WATERMARK / 3, right: -WATERMARK / 3 }} />
        <AppText variant="caption" tone="onDarkMuted" numberOfLines={1}>
          {t("darshan.todayTitle")} · {loc(temple.name)}{city ? `, ${loc(city.name)}` : ""}
        </AppText>
        <AppText variant="title_lg" tone="onDark">{loc(darshan.title)}</AppText>

        <PressableScale onPress={open} accessibilityRole="button" accessibilityLabel={t("darshan.watchNow")} style={{ marginTop: PILL_RISE }}>
          <View style={{ aspectRatio: DARSHAN.playerAspectRatio, borderRadius: tokens.radius.button, overflow: "hidden", backgroundColor: C.surface_dark, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.glass_on_dark }}>
            {still ? (
              <Image source={{ uri: still }} resizeMode="cover" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
            ) : (
              <>
                <Gradient fill name="player" />
                <View style={{ position: "absolute", opacity: 0.5 }}><TempleArt imageKey={temple.image_key} color={C.on_dark_muted} size={ART} /></View>
              </>
            )}
            <Gradient fill name="image_scrim" direction="vertical" />
            <View style={{ width: PLAY, height: PLAY, borderRadius: PLAY / 2, alignItems: "center", justifyContent: "center", backgroundColor: C.glass_play, borderWidth: 1.5, borderColor: C.glass_on_dark_border }}>
              <Ionicons name={following ? "play" : "lock-closed"} size={PLAY * 0.42} color={C.on_dark} style={following ? { marginLeft: S.xs } : undefined} />
            </View>
            {!live && darshan.scheduled_at ? (
              <View style={{ position: "absolute", bottom: S.sm, right: S.sm, backgroundColor: C.tile_scrim, borderRadius: tokens.radius.pill, paddingHorizontal: S.sm, paddingVertical: S.xxs }}>
                <AppText variant="caption" tone="onDark">{formatTime(darshan.scheduled_at)}</AppText>
              </View>
            ) : null}
          </View>
          {/* The badge sits across the top edge of the picture. */}
          <View style={{ position: "absolute", top: -PILL_RISE, left: S.md }}>
            {live ? <LivePill /> : <DarshanBadge state={darshan.state} />}
          </View>
        </PressableScale>

        {following ? (
          <AppText variant="caption" tone="onDarkMuted">{t(live ? "darshan.watchLive" : "darshan.watchLater")}</AppText>
        ) : (
          // Live darshan is for the temple's followers; this is where a devotee starts.
          <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
            <AppText variant="caption" tone="onDarkMuted" style={{ flex: 1 }}>{t("darshan.followPrompt", { temple: loc(temple.name) })}</AppText>
            <PressableScale
              onPress={() => { tap(); void setFollowing(temple.id, true); }}
              accessibilityRole="button"
              style={{ backgroundColor: C.on_dark, borderRadius: tokens.radius.pill, paddingHorizontal: S.md, paddingVertical: S.sm }}
            >
              <AppText variant="label">{t("darshan.followShort")}</AppText>
            </PressableScale>
          </View>
        )}
      </View>
    </View>
  );
});
