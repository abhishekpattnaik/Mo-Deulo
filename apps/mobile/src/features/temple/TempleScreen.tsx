import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useRef, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { MANDIR } from "@/config";
import type { IconName } from "@/core/feature";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, BrandFooter, Button, MockBadge, Notice, PressableScale, Screen, ScreenHeader, SectionTitle } from "@/core/ui";
import { ITEM_ICONS, ITEM_KINDS, type ItemKind } from "./data/items";
import { pickPhoto } from "./data/photos";
import { MandirScene, type MandirSceneHandle } from "./scene/MandirScene";
import { useMandir } from "./state/useMandir";

const S = tokens.spacing;
const R = tokens.radius.card;
const CONTROL_HEIGHT = 48;
const CONTROL_ICON = 18;
const TRAY_ICON = 24;
const DISABLED_OPACITY = 0.4;

const TrayButton = React.memo(function TrayButton({ kind, label, active, onPress }: { kind: ItemKind; label: string; active: boolean; onPress: (k: ItemKind) => void }) {
  const { colors, accent } = useTheme();
  return (
    <PressableScale
      onPress={() => onPress(kind)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={{
        width: "31%", flexGrow: 1, alignItems: "center", gap: S.xs, paddingVertical: S.sm + S.xs,
        borderRadius: tokens.radius.button, borderWidth: 1,
        borderColor: active ? accent.accent_primary : accent.accent_border,
        backgroundColor: active ? accent.accent_primary : accent.accent_soft_bg,
      }}
    >
      <Ionicons name={ITEM_ICONS[kind]} size={TRAY_ICON} color={active ? accent.on_accent_text : accent.accent_primary} />
      <AppText variant="caption" tone={active ? "onAccent" : "secondary"} style={{ color: active ? accent.on_accent_text : colors.text_secondary }}>
        {label}
      </AppText>
    </PressableScale>
  );
});

export function TempleScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { layout, loaded, selected, select, place, clear, setShelves } = useMandir();
  const [notice, setNotice] = useState<{ text: string; tone: "info" | "error" } | null>(null);
  const scene = useRef<MandirSceneHandle | null>(null);

  const selectedItem = selected ? layout.slots[selected] : undefined;

  const selectPlace = useCallback((id: string | null) => { setNotice(null); select(id); }, [select]);

  const choose = useCallback(async (kind: ItemKind) => {
    if (!selected) { setNotice({ text: t("temple.selectFirst"), tone: "info" }); return; }
    setNotice(null);
    if (kind !== "photo") { place(selected, { kind }); return; }
    try {
      const photoUri = await pickPhoto();
      if (photoUri) place(selected, { kind: "photo", photoUri });
    } catch {
      setNotice({ text: t("temple.photoFailed"), tone: "error" });
    }
  }, [selected, place, t]);

  const control = (icon: IconName, label: string, onPress: () => void, enabled: boolean) => (
    <PressableScale
      onPress={onPress}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        flex: 1, minHeight: CONTROL_HEIGHT, borderRadius: tokens.radius.button, borderWidth: 1, borderColor: colors.border_default,
        backgroundColor: colors.bg_surface, alignItems: "center", justifyContent: "center", gap: S.xxs,
        paddingHorizontal: S.xs, opacity: enabled ? 1 : DISABLED_OPACITY,
      }}
    >
      <Ionicons name={icon} size={CONTROL_ICON} color={colors.text_primary} />
      <AppText variant="caption" tone="secondary" style={{ textAlign: "center" }} numberOfLines={1}>{label}</AppText>
    </PressableScale>
  );

  return (
    <Screen header={<ScreenHeader title={t("temple.title")} right={<MockBadge />} />}>
      {/* The share card: the 3D mandir plus the official footer */}
      <View style={[
        { borderRadius: R, borderWidth: 1, borderColor: colors.border_default, backgroundColor: colors.bg_surface },
        shadow("raised"),
      ]}>
        <View style={{ width: "100%", aspectRatio: MANDIR.viewAspectRatio, borderTopLeftRadius: R - 1, borderTopRightRadius: R - 1, overflow: "hidden", backgroundColor: tokens.mandir.backdrop }}>
          {loaded && <MandirScene layout={layout} selected={selected} onSelect={selectPlace} handle={scene} />}
        </View>
        <View style={{ padding: S.sm }}>
          <BrandFooter withLogo />
        </View>
      </View>

      <AppText variant="caption" tone="secondary" style={{ textAlign: "center" }}>{t("temple.hint")}</AppText>

      {notice && <Notice tone={notice.tone} text={notice.text} />}

      {/* What to keep in the selected place */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
        {ITEM_KINDS.map((kind) => (
          <TrayButton key={kind} kind={kind} label={t(`temple.items.${kind}`)} active={selectedItem?.kind === kind} onPress={choose} />
        ))}
      </View>

      <View style={{ flexDirection: "row", gap: S.sm }}>
        {control("trash-outline", t("temple.remove"), () => selected && clear(selected), !!selectedItem)}
        {control("scan-outline", t("temple.resetView"), () => scene.current?.resetView(), true)}
      </View>

      <SectionTitle title={t("temple.shelves", { n: layout.shelves })} />
      <View style={{ flexDirection: "row", gap: S.sm }}>
        {control("remove-circle-outline", t("temple.removeShelf"), () => setShelves(layout.shelves - 1), layout.shelves > MANDIR.minShelves)}
        {control("add-circle-outline", t("temple.addShelf"), () => setShelves(layout.shelves + 1), layout.shelves < MANDIR.maxShelves)}
      </View>

      <Button
        label={t("temple.generate3d")}
        variant="secondary"
        onPress={() => setNotice({ text: t("temple.generate3dMock"), tone: "info" })}
      />
      <Button label={t("temple.save")} onPress={() => setNotice({ text: t("temple.saveMock"), tone: "info" })} />
      <AppText variant="caption" tone="muted" style={{ textAlign: "center" }}>{t("temple.sampleModels")}</AppText>
    </Screen>
  );
}
