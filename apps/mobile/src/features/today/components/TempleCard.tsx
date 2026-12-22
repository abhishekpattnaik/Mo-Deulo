import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { TempleArt, templeForCity, useCities, useLocalized, useTemples } from "@/core/catalog";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Card, Chip } from "@/core/ui";

const S = tokens.spacing;

/** The devotee's temple, with the city picker. */
export const TempleCard = React.memo(function TempleCard() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { accent } = useTheme();
  const { cityId, setCity } = usePrefs();
  const cities = useCities();
  useTemples();
  const temple = templeForCity(cityId);
  return (
    <Card style={[{ flexDirection: "row", gap: S.md, alignItems: "center" }, shadow("raised")]}>
      <TempleArt imageKey={temple.image_key} color={accent.accent_primary} />
      <View style={{ flex: 1, gap: S.xs }}>
        <AppText variant="title_md">{loc(temple.name)}</AppText>
        <AppText tone="secondary">{loc(temple.deity)}</AppText>
        {cityId === null && <AppText variant="caption" tone="accent">{t("today.selectCity")}</AppText>}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm, marginTop: S.xs }}>
          {cities.map((c) => (
            <Chip key={c.id} label={loc(c.name)} selected={cityId === c.id} onPress={() => setCity(c.id)} />
          ))}
        </View>
      </View>
    </Card>
  );
});
