import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { Chip } from "@/core/ui/Chip";
import { templeForCity, useTemples } from "./temples";
import { useLocalized } from "./useLocalized";

/** Temple selection that starts on the devotee's city and follows it when the city changes. */
export function useTempleSelection() {
  const { cityId } = usePrefs();
  useTemples(); // re-evaluate when server data arrives
  const cityTempleId = templeForCity(cityId).id;
  const [templeId, setTempleId] = useState(cityTempleId);
  useEffect(() => setTempleId(cityTempleId), [cityTempleId]);
  return [templeId, setTempleId] as const;
}

export const TempleSwitcher = React.memo(function TempleSwitcher({ templeId, onChange }: { templeId: string; onChange: (id: string) => void }) {
  const loc = useLocalized();
  const temples = useTemples();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: tokens.spacing.sm }}>
      {temples.map((x) => (
        <Chip key={x.id} label={loc(x.name)} selected={x.id === templeId} onPress={() => onChange(x.id)} />
      ))}
    </View>
  );
});
