import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { SevaOffering } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES } from "@/config";
import { TempleSwitcher, useLocalized, useTempleSelection } from "@/core/catalog";
import type { IconName } from "@/core/feature";
import { formatMoney } from "@/core/format";
import { AppText, Card, IconTile, MockBadge, PressableScale, Screen, ScreenHeader, SectionTitle } from "@/core/ui";
import { sevasForTemple, useBookingCatalog } from "../data/sevas";

const S = tokens.spacing;

const SevaRow = React.memo(function SevaRow({ seva, icon, onOpen }: { seva: SevaOffering; icon: IconName; onOpen: (id: string) => void }) {
  const loc = useLocalized();
  return (
    <PressableScale onPress={() => onOpen(seva.id)} accessibilityRole="button">
      <Card style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
        <IconTile icon={icon} gradient={seva.kind === "grah_pravesh" ? "feature_temple" : "feature_booking"} />
        <View style={{ flex: 1, gap: S.xxs }}>
          <AppText variant="title_md">{loc(seva.name)}</AppText>
          <AppText variant="caption" tone="secondary">{loc(seva.description)}</AppText>
        </View>
        <AppText variant="price" tone="accent">{formatMoney(seva.price_paise)}</AppText>
      </Card>
    </PressableScale>
  );
});

export function BookIndexScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [templeId, setTempleId] = useTempleSelection();
  const catalog = useBookingCatalog();

  const { templeSevas, grahPravesh } = useMemo(() => {
    const all = sevasForTemple(templeId);
    return {
      templeSevas: all.filter((s) => s.kind === "seva"),
      grahPravesh: all.filter((s) => s.kind === "grah_pravesh"),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templeId, catalog]);

  const open = React.useCallback(
    (sevaId: string) => router.push({ pathname: ROUTES.sevaDetails, params: { sevaId } }),
    [router],
  );

  return (
    <Screen header={<ScreenHeader title={t("booking.book.title")} right={<MockBadge />} />}>
      <TempleSwitcher templeId={templeId} onChange={setTempleId} />

      <SectionTitle title={t("booking.book.templeSevas")} />
      <View style={{ gap: S.sm }}>
        {templeSevas.map((s) => <SevaRow key={s.id} seva={s} icon="flower" onOpen={open} />)}
      </View>

      <SectionTitle title={t("booking.book.grahPravesh")} />
      <View style={{ gap: S.sm }}>
        {grahPravesh.map((s) => <SevaRow key={s.id} seva={s} icon="home" onOpen={open} />)}
      </View>
    </Screen>
  );
}
