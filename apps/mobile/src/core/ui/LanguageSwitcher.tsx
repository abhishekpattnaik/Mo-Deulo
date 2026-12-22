import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { LOCALES } from "@/config";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { Chip } from "./Chip";

export const LanguageSwitcher = React.memo(function LanguageSwitcher({ onDark }: { onDark?: boolean }) {
  const { locale, setLocale } = usePrefs();
  return (
    <View style={{ flexDirection: "row", gap: tokens.spacing.sm, flexWrap: "wrap" }}>
      {LOCALES.map((l) => (
        <Chip key={l.code} label={l.native} script={l.code} selected={locale === l.code} onPress={() => setLocale(l.code)} onDark={onDark} />
      ))}
    </View>
  );
});
