import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { Canvas, Group } from "@shopify/react-native-skia";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture, usePinchGesture } from "react-native-gesture-handler";
import { useTranslation } from "react-i18next";
import Animated, { makeMutable, useAnimatedStyle, useDerivedValue, useSharedValue, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { tokens } from "@modeula/ui-tokens";
import { STORAGE_KEYS, TEMPLE_CANVAS as CFG } from "@/config";
import type { IconName } from "@/core/feature";
import { shadow } from "@/core/theme/shadow";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, BrandFooter, Button, MockBadge, PressableScale, Screen, ScreenHeader } from "@/core/ui";
import { Backdrop } from "./components/Backdrop";
import { ELEMENT_KINDS, ELEMENT_SIZE, ElementArt, type ElementKind } from "./components/elements";

const S = tokens.spacing;
const HALF = ELEMENT_SIZE / 2;
const CONTROL_HEIGHT = 48;
const CONTROL_ICON = 18;
const DISABLED_OPACITY = 0.4;
const SELECTION_RADIUS = 12;
const clampScale = (v: number) => Math.min(CFG.maxScale, Math.max(CFG.minScale, v));

interface Item {
  id: string;
  kind: ElementKind;
  x: SharedValue<number>;
  y: SharedValue<number>;
  scale: SharedValue<number>;
}
/** Saved form: positions are fractions of the canvas so they survive a different screen size. */
interface SavedItem { kind: ElementKind; nx: number; ny: number; scale: number }

/** Skia drawing of one placed element, positioned on the UI thread. */
const ItemDrawing = React.memo(function ItemDrawing({ item }: { item: Item }) {
  const transform = useDerivedValue(() => [
    { translateX: item.x.value }, { translateY: item.y.value }, { scale: item.scale.value },
  ]);
  return (
    <Group transform={transform}>
      <ElementArt kind={item.kind} />
    </Group>
  );
});

interface HandleProps {
  item: Item; selected: boolean; width: number; height: number;
  onSelect: (id: string) => void; onSettle: () => void;
}

/** Transparent touch target that sits over the drawing and moves with it. */
const ItemHandle = React.memo(function ItemHandle({ item, selected, width, height, onSelect, onSettle }: HandleProps) {
  const { colors } = useTheme();
  const { id, x, y, scale } = item;

  const pan = usePanGesture({
    maxPointers: 1, // two fingers are for the canvas-level pinch
    onBegin: () => {
      "worklet";
      scheduleOnRN(onSelect, id);
    },
    onUpdate: (e) => {
      "worklet";
      x.value = Math.min(width, Math.max(0, x.value + e.changeX));
      y.value = Math.min(height, Math.max(0, y.value + e.changeY));
    },
    onFinalize: () => {
      "worklet";
      scheduleOnRN(onSettle);
    },
  });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value - HALF }, { translateY: y.value - HALF }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessibilityRole="adjustable"
        style={[
          {
            position: "absolute", left: 0, top: 0, width: ELEMENT_SIZE, height: ELEMENT_SIZE, borderRadius: SELECTION_RADIUS,
            borderWidth: selected ? 1.5 : 0, borderStyle: "dashed", borderColor: colors.text_primary,
          },
          style,
        ]}
      />
    </GestureDetector>
  );
});

const TrayButton = React.memo(function TrayButton({ kind, label, onAdd }: { kind: ElementKind; label: string; onAdd: (k: ElementKind) => void }) {
  const { accent } = useTheme();
  const half = CFG.trayIconSize / 2;
  return (
    <PressableScale
      onPress={() => onAdd(kind)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        width: "31%", flexGrow: 1, alignItems: "center", gap: S.xxs, paddingVertical: S.sm,
        borderRadius: tokens.radius.button, borderWidth: 1,
        borderColor: accent.accent_border, backgroundColor: accent.accent_soft_bg,
      }}
    >
      <Canvas style={{ width: CFG.trayIconSize, height: CFG.trayIconSize }}>
        <Group transform={[{ translateX: half }, { translateY: half }, { scale: CFG.trayIconScale }]}>
          <ElementArt kind={kind} />
        </Group>
      </Canvas>
      <AppText variant="caption" tone="secondary">{label}</AppText>
    </PressableScale>
  );
});

export function TempleScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;
  const loaded = useRef(false);
  const nextId = useRef(1);

  const makeItem = (kind: ElementKind, x: number, y: number, scale: number): Item => ({
    id: `item-${nextId.current++}`, kind, x: makeMutable(x), y: makeMutable(y), scale: makeMutable(scale),
  });

  const save = useCallback((list: Item[] = itemsRef.current) => {
    if (!size) return;
    const data: SavedItem[] = list.map((i) => ({
      kind: i.kind, nx: i.x.value / size.w, ny: i.y.value / size.h, scale: i.scale.value,
    }));
    AsyncStorage.setItem(STORAGE_KEYS.temple, JSON.stringify(data)).catch(() => {});
  }, [size]);
  const settle = useCallback(() => save(), [save]);

  // Restore the saved arrangement once the canvas size is known.
  useEffect(() => {
    if (!size || loaded.current) return;
    loaded.current = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEYS.temple);
        const data = raw ? (JSON.parse(raw) as SavedItem[]) : [];
        const valid = data.filter((d) => (ELEMENT_KINDS as readonly string[]).includes(d.kind)).slice(0, CFG.maxItems);
        if (valid.length > 0) setItems(valid.map((d) => makeItem(d.kind, d.nx * size.w, d.ny * size.h, d.scale)));
      } catch {
        // unreadable storage: start with an empty temple
      }
    })();
  }, [size]);

  const add = useCallback((kind: ElementKind) => {
    if (!size) return;
    const current = itemsRef.current;
    if (current.length >= CFG.maxItems) { setNotice(t("temple.limit", { n: CFG.maxItems })); return; }
    setNotice(null);
    // Stagger new items a little so they do not stack exactly on top of each other.
    const offset = (current.length % CFG.staggerCycle - Math.floor(CFG.staggerCycle / 2)) * CFG.staggerStep;
    const item = makeItem(kind, size.w / 2 + offset, size.h * CFG.spawnY + offset, 1);
    const next = [...current, item];
    setItems(next);
    setSelectedId(item.id);
    save(next);
  }, [size, save, t]);

  const selected = items.find((i) => i.id === selectedId) ?? null;

  const resize = (factor: number) => {
    if (!selected) return;
    selected.scale.value = clampScale(selected.scale.value * factor);
    save();
  };
  const remove = () => {
    if (!selected) return;
    const next = items.filter((i) => i.id !== selected.id);
    setItems(next);
    setSelectedId(null);
    save(next);
  };
  const clear = () => { setItems([]); setSelectedId(null); save([]); };

  // Pinch anywhere on the canvas resizes the selected item.
  const selectedScale = selected?.scale ?? null;
  const fallbackScale = useSharedValue(1);
  const pinchTarget = selectedScale ?? fallbackScale;
  const pinch = usePinchGesture({
    enabled: selectedScale !== null,
    onUpdate: (e) => {
      "worklet";
      pinchTarget.value = Math.min(CFG.maxScale, Math.max(CFG.minScale, pinchTarget.value * e.scaleChange));
    },
    onFinalize: () => {
      "worklet";
      scheduleOnRN(settle);
    },
  });

  const control = (name: IconName, label: string, onPress: () => void, enabled: boolean) => (
    <PressableScale
      onPress={onPress}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        flex: 1, minHeight: CONTROL_HEIGHT, borderRadius: tokens.radius.button, borderWidth: 1, borderColor: colors.border_default,
        backgroundColor: colors.bg_surface, alignItems: "center", justifyContent: "center", gap: S.xxs,
        opacity: enabled ? 1 : DISABLED_OPACITY,
      }}
    >
      <Ionicons name={name} size={CONTROL_ICON} color={colors.text_primary} />
      <AppText variant="caption" tone="secondary">{label}</AppText>
    </PressableScale>
  );

  return (
    <Screen header={<ScreenHeader title={t("temple.title")} right={<MockBadge />} />}>
      {/* The share card: canvas plus the official footer. */}
      <View style={[
        { borderRadius: tokens.radius.card, borderWidth: 1, borderColor: colors.border_default, backgroundColor: colors.bg_surface },
        shadow("raised"),
      ]}>
        <View style={{ borderTopLeftRadius: tokens.radius.card - 1, borderTopRightRadius: tokens.radius.card - 1, overflow: "hidden" }}>
          <GestureDetector gesture={pinch}>
            <View
              style={{ width: "100%", aspectRatio: CFG.aspectRatio }}
              onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
            >
              {size && (
                <>
                  <Canvas style={{ width: size.w, height: size.h }}>
                    <Backdrop width={size.w} height={size.h} />
                    {items.map((item) => <ItemDrawing key={item.id} item={item} />)}
                  </Canvas>
                  {/* Tapping empty space clears the selection. */}
                  <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedId(null)} />
                  {items.map((item) => (
                    <ItemHandle
                      key={item.id}
                      item={item}
                      selected={item.id === selectedId}
                      width={size.w}
                      height={size.h}
                      onSelect={setSelectedId}
                      onSettle={settle}
                    />
                  ))}
                </>
              )}
            </View>
          </GestureDetector>
        </View>
        <View style={{ padding: S.sm }}>
          <BrandFooter withLogo />
        </View>
      </View>

      <AppText variant="caption" tone="secondary" style={{ textAlign: "center" }}>{t("temple.hint")}</AppText>

      {/* Tray of bundled elements */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
        {ELEMENT_KINDS.map((kind) => <TrayButton key={kind} kind={kind} label={t(`temple.items.${kind}`)} onAdd={add} />)}
      </View>

      {/* Button alternatives to the pinch gesture, plus remove and clear */}
      <View style={{ flexDirection: "row", gap: S.sm }}>
        {control("remove-circle-outline", t("temple.smaller"), () => resize(1 / CFG.resizeStep), !!selected)}
        {control("add-circle-outline", t("temple.bigger"), () => resize(CFG.resizeStep), !!selected)}
        {control("trash-outline", t("temple.remove"), remove, !!selected)}
        {control("refresh-outline", t("temple.clear"), clear, items.length > 0)}
      </View>

      {!!notice && <AppText variant="caption" tone="secondary" style={{ textAlign: "center" }}>{notice}</AppText>}
      <Button label={t("temple.save")} onPress={() => setNotice(t("temple.saveMock"))} />
    </Screen>
  );
}
