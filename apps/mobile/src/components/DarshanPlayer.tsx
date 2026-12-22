import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { Darshan } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { ThemeScope } from "@/theme/ThemeProvider";
import { AppText } from "./AppText";
import { DarshanBadge } from "./DarshanBadge";
import { formatTime } from "./formatTime";
import { PressableScale } from "./PressableScale";
import { useLocalized } from "./useLocalized";

const S = tokens.spacing;
// Fixed neutral surface: the player area never takes the lucky colour.
const SURFACE = "#1F1610";
const ON_SURFACE = "#FFFFFF";
const ON_SURFACE_DIM = "#D6CCC2";

/**
 * Phase 1 player shell for every Darshan state. In Phase 4 the play surface is
 * replaced by the official YouTube IFrame Player (tap-to-play, native controls,
 * no background or audio-only playback). The frame is 16:9 and never smaller
 * than 200x200 CSS px, and is always wrapped in freezeTheme.
 */
export function DarshanPlayer({ darshan }: { darshan: Darshan }) {
  const { t } = useTranslation();
  const loc = useLocalized();
  const [tapped, setTapped] = useState(false);
  useEffect(() => setTapped(false), [darshan.id]);

  const playable = darshan.state === "live" || darshan.state === "replay";
  const message =
    darshan.state === "upcoming" ? t("darshan.startsAt", { time: formatTime(darshan.scheduled_at) })
    : darshan.state === "awaiting_broadcast" ? t("darshan.awaitingMsg")
    : darshan.state === "unavailable" ? t("darshan.unavailableMsg")
    : tapped ? t("darshan.playerMock")
    : t("darshan.tapToPlay");
  const icon =
    darshan.state === "upcoming" ? "time-outline"
    : darshan.state === "awaiting_broadcast" ? "hourglass-outline"
    : darshan.state === "unavailable" ? "alert-circle-outline"
    : "play";

  const body = (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: S.sm, padding: S.md }}>
      <View style={{
        width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center",
        backgroundColor: playable ? ON_SURFACE : "transparent",
      }}>
        <Ionicons name={icon} size={playable ? 26 : 36} color={playable ? SURFACE : ON_SURFACE_DIM} />
      </View>
      <AppText style={{ color: ON_SURFACE_DIM, textAlign: "center" }}>{message}</AppText>
    </View>
  );

  return (
    <ThemeScope freezeTheme>
      <View style={{
        width: "100%", aspectRatio: 16 / 9, minHeight: 200, minWidth: 200,
        backgroundColor: SURFACE, borderRadius: tokens.radius.card, overflow: "hidden",
      }}>
        <View style={{ position: "absolute", top: S.sm + 4, left: S.sm + 4, right: S.sm + 4, zIndex: 1, gap: S.xs }}>
          <DarshanBadge state={darshan.state} />
          <AppText variant="title_md" style={{ color: ON_SURFACE }} numberOfLines={1}>{loc(darshan.title)}</AppText>
        </View>
        {playable ? (
          <PressableScale
            onPress={() => setTapped(true)}
            accessibilityRole="button"
            accessibilityLabel={t("darshan.tapToPlay")}
            style={{ flex: 1 }}
          >
            {body}
          </PressableScale>
        ) : body}
      </View>
    </ThemeScope>
  );
}
