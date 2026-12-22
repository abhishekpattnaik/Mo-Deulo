import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Linking, View } from "react-native";
import { useTranslation } from "react-i18next";
import type { Darshan, DarshanState } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { DARSHAN } from "@/config";
import { useLocalized } from "@/core/catalog";
import type { IconName } from "@/core/feature";
import { formatTime } from "@/core/format";
import { shadow } from "@/core/theme/shadow";
import { ThemeScope } from "@/core/theme/ThemeProvider";
import { AppText, Gradient, PressableScale } from "@/core/ui";
import { DarshanBadge } from "./DarshanBadge";
import { YouTubeFrame } from "./YouTubeFrame";

const S = tokens.spacing;
const C = tokens.colors;
const PLAY_SIZE = 56;
const PLAY_ICON = 26;
const STATE_ICON = 36;
const INSET = S.sm + S.xs;

const STATE_ICONS: Record<DarshanState, IconName> = {
  upcoming: "time-outline",
  awaiting_broadcast: "hourglass-outline",
  unavailable: "alert-circle-outline",
  live: "play",
  replay: "play",
};

/**
 * The player for every Darshan state. A live or replayed darshan with a video
 * plays in the official YouTube IFrame Player (tap-to-play, native controls,
 * no background or audio-only playback). If YouTube will not show the video
 * embedded, or no video is connected, the frame says so and offers the link
 * to YouTube instead. Sizes come from DARSHAN in config, and the frame is
 * always wrapped in freezeTheme.
 */
export const DarshanPlayer = React.memo(function DarshanPlayer({ darshan }: { darshan: Darshan }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  // The video the player refused, if any: its error applies to that video only.
  const [refused, setRefused] = useState<string | null>(null);
  useEffect(() => setRefused(null), [darshan.id]);

  const playable = darshan.state === "live" || darshan.state === "replay";
  const videoId = playable ? darshan.youtube_video_id : undefined;
  const embedded = !!videoId && refused !== videoId;
  // Where to send the devotee when the video cannot be shown here.
  const link = playable ? darshan.fallback_url ?? (videoId ? DARSHAN.watchUrl(videoId) : undefined) : undefined;
  const message =
    darshan.state === "upcoming" ? t("darshan.startsAt", { time: formatTime(darshan.scheduled_at) })
    : darshan.state === "awaiting_broadcast" ? t("darshan.awaitingMsg")
    : darshan.state === "unavailable" ? t("darshan.unavailableMsg")
    : videoId ? t("darshan.cannotEmbed")
    : t("darshan.noVideo");

  const body = (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: S.sm, padding: S.md }}>
      <View style={{
        width: PLAY_SIZE, height: PLAY_SIZE, borderRadius: PLAY_SIZE / 2, alignItems: "center", justifyContent: "center",
        backgroundColor: playable ? C.on_dark : C.transparent,
      }}>
        <Ionicons
          name={STATE_ICONS[darshan.state]}
          size={playable ? PLAY_ICON : STATE_ICON}
          color={playable ? C.surface_dark : C.on_dark_muted}
        />
      </View>
      <AppText tone="onDarkMuted" style={{ textAlign: "center" }}>{message}</AppText>
      {link ? <AppText variant="caption" tone="onDark" style={{ textDecorationLine: "underline" }}>{t("darshan.openYouTube")}</AppText> : null}
    </View>
  );

  return (
    <ThemeScope freezeTheme>
      <View style={[
        {
          width: "100%", aspectRatio: DARSHAN.playerAspectRatio,
          minHeight: DARSHAN.playerMinSize, minWidth: DARSHAN.playerMinSize,
          backgroundColor: C.surface_dark, borderRadius: tokens.radius.card,
        },
        shadow("raised"),
      ]}>
        {/* Fixed neutral surface: the player area never takes the lucky colour. */}
        <Gradient fill name="player" style={{ borderRadius: tokens.radius.card }} />
        {embedded ? (
          // Nothing is drawn over the official player: its own poster, title and controls are shown as they are.
          <YouTubeFrame videoId={videoId} onError={() => setRefused(videoId)} />
        ) : (
          <>
            <View style={{ position: "absolute", top: INSET, left: INSET, right: INSET, zIndex: 1, gap: S.xs }} pointerEvents="none">
              <DarshanBadge state={darshan.state} />
              <AppText variant="title_md" tone="onDark" numberOfLines={1}>{loc(darshan.title)}</AppText>
            </View>
            {link ? (
              <PressableScale onPress={() => void Linking.openURL(link)} accessibilityRole="link" accessibilityLabel={t("darshan.openYouTube")} style={{ flex: 1 }}>
                {body}
              </PressableScale>
            ) : body}
          </>
        )}
      </View>
    </ThemeScope>
  );
});
