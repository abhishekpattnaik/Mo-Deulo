import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "./AppText";

const C = tokens.colors;

/** Inline message box. `error` is announced to screen readers as an alert. */
export const Notice = React.memo(function Notice({ text, tone }: { text: string; tone: "error" | "info" }) {
  const error = tone === "error";
  return (
    <View
      accessibilityRole={error ? "alert" : undefined}
      style={{
        backgroundColor: error ? C.status_error_soft : C.bg_subtle,
        borderColor: error ? C.status_error_border : C.border_default,
        borderWidth: 1, borderRadius: tokens.radius.button, padding: tokens.spacing.md - tokens.spacing.xs,
      }}
    >
      <AppText tone={error ? "error" : "secondary"}>{text}</AppText>
    </View>
  );
});
