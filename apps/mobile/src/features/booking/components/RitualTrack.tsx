import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { FulfilmentStatus } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import type { IconName } from "@/core/feature";
import { AppText } from "@/core/ui";

const S = tokens.spacing;
const C = tokens.colors;
const TRACK: FulfilmentStatus[] = ["awaiting_trust", "accepted", "assigned_to_pandit", "completed"];
const ICON = 22;
const LINE_WIDTH = 2;
const LINE_MIN_HEIGHT = 14;
/** A missed ritual had reached the pandit stage, so the first three steps show as passed. */
const MISSED_REACHED = 2;

type StepState = "done" | "current" | "todo" | "missed";
const ICONS: Record<StepState, IconName> = {
  done: "checkmark-circle", missed: "close-circle", current: "radio-button-on", todo: "ellipse-outline",
};
const COLOURS: Record<StepState, string> = {
  done: C.status_success, missed: C.status_error, current: C.text_primary, todo: C.border_default,
};

/** Ritual track: AWAITING_TRUST → ACCEPTED → ASSIGNED_TO_PANDIT → COMPLETED, with MISSED as a branch. */
export const RitualTrack = React.memo(function RitualTrack({ status }: { status: FulfilmentStatus }) {
  const { t } = useTranslation();
  const missed = status === "missed";
  const reached = missed ? MISSED_REACHED : TRACK.indexOf(status);
  const steps: { key: FulfilmentStatus; state: StepState }[] = TRACK.map((key, i) => ({
    key,
    state: i < reached || (i === reached && (status === "completed" || missed)) ? "done" : i === reached ? "current" : "todo",
  }));
  if (missed) steps[steps.length - 1] = { key: "missed", state: "missed" };

  return (
    <View>
      {steps.map((s, i) => (
        <View key={s.key} style={{ flexDirection: "row", gap: S.md - S.xs }}>
          <View style={{ alignItems: "center", width: ICON }}>
            <Ionicons name={ICONS[s.state]} size={ICON} color={COLOURS[s.state]} />
            {i < steps.length - 1 && <View style={{ width: LINE_WIDTH, flex: 1, minHeight: LINE_MIN_HEIGHT, backgroundColor: C.border_default }} />}
          </View>
          <AppText
            tone={s.state === "todo" ? "muted" : s.state === "missed" ? "error" : "primary"}
            variant={s.state === "current" || s.state === "missed" ? "title_md" : "body"}
            style={{ flex: 1, paddingBottom: S.sm }}
          >
            {t(`booking.status.fulfilment.${s.key}`)}
          </AppText>
        </View>
      ))}
    </View>
  );
});
