import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import type { SevaOffering } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { formatMoney } from "@/components/format";
import { MockBadge } from "@/components/MockBadge";
import { PressableScale } from "@/components/PressableScale";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useLocalized } from "@/components/useLocalized";
import { sevas } from "@/mocks/sevas";
import { DEFAULT_CITY_ID, temples } from "@/mocks/temples";
import { usePrefs } from "@/state/prefs";
import { useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;

export default function BookIndex() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { colors, accent } = useTheme();
  const { cityId } = usePrefs();

  const cityTempleId = (temples.find((x) => x.city_id === (cityId ?? DEFAULT_CITY_ID)) ?? temples[0]).id;
  const [templeId, setTempleId] = useState(cityTempleId);
  useEffect(() => setTempleId(cityTempleId), [cityTempleId]);

  const forTemple = sevas.filter((s) => s.temple_id === templeId);
  const templeSevas = forTemple.filter((s) => s.kind === "seva");
  const grahPravesh = forTemple.filter((s) => s.kind === "grah_pravesh");

  const row = (s: SevaOffering, icon: React.ComponentProps<typeof Ionicons>["name"]) => (
    <PressableScale
      key={s.id}
      onPress={() => router.push({ pathname: "/book/[sevaId]", params: { sevaId: s.id } })}
      accessibilityRole="button"
    >
      <Card style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
        <View style={{
          width: 44, height: 44, borderRadius: tokens.radius.button, alignItems: "center", justifyContent: "center",
          backgroundColor: accent.accent_soft_bg, borderWidth: 1, borderColor: accent.accent_border,
        }}>
          <Ionicons name={icon} size={22} color={accent.accent_primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="title_md">{loc(s.name)}</AppText>
          <AppText variant="caption" tone="secondary">{loc(s.description)}</AppText>
        </View>
        <AppText variant="price">{formatMoney(s.price_paise)}</AppText>
      </Card>
    </PressableScale>
  );

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScreenHeader title={t("book.title")} right={<MockBadge />} />
      <ScrollView contentContainerStyle={{ padding: S.md, paddingTop: S.sm, gap: S.md, paddingBottom: S.xl }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
          {temples.map((x) => (
            <Chip key={x.id} label={loc(x.name)} selected={x.id === templeId} onPress={() => setTempleId(x.id)} />
          ))}
        </View>

        <AppText variant="title_md">{t("book.templeSevas")}</AppText>
        <View style={{ gap: S.sm }}>{templeSevas.map((s) => row(s, "flower-outline"))}</View>

        <AppText variant="title_md">{t("book.grahPravesh")}</AppText>
        <View style={{ gap: S.sm }}>{grahPravesh.map((s) => row(s, "home-outline"))}</View>
      </ScrollView>
    </SafeAreaView>
  );
}
