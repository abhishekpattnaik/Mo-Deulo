import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { Canvas, Group } from "@shopify/react-native-skia";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { GestureDetector, usePanGesture, usePinchGesture } from "react-native-gesture-handler";
import { useTranslation } from "react-i18next";
import Animated, { makeMutable, useAnimatedStyle, useDerivedValue, useSharedValue, type SharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { tokens } from "@modeula/ui-tokens";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { MockBadge } from "@/components/MockBadge";
import { PressableScale } from "@/components/PressableScale";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Backdrop } from "@/temple/Backdrop";
import { ELEMENT_KINDS, ELEMENT_SIZE, ElementArt, type ElementKind } from "@/temple/elements";
import { useTheme } from "@/theme/ThemeProvider";

const S = tokens.spacing;
const STORAGE_KEY = "modeula.temple.v1";
const MAX_ITEMS = 12;
const MIN_SCALE = 0.5;
const MAX_SCALE = 2.5;
const HALF = ELEMENT_SIZE / 2;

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
function ItemDrawing({ item }: { item: Item }) {
  const transform = useDerivedValue(() => [
    { translateX: item.x.value }, { translateY: item.y.value }, { scale: item.scale.value },
  ]);
  return (
    <Group transform={transform}>
      <ElementArt kind={item.kind} />
    </Group>
  );
}

/** Transparent touch target that sits over the drawing and moves with it. */
function ItemHandle({
  item, selected, bounds, onSelect, onSettle,
}: {
  item: Item; selected: boolean; bounds: { w: number; h: number }; onSelect: (id: string) => void; onSettle: () => void;
}) {
  const { colors } = useTheme();
  const { id, x, y, scale } = item;
  const { w, h } = bounds;

  const pan = usePanGesture({
    maxPointers: 1, // two fingers are for the canvas-level pinch
    onBegin: () => {
      "worklet";
      scheduleOnRN(onSelect, id);
    },
    onUpdate: (e) => {
      "worklet";
      x.value = Math.min(w, Math.max(0, x.value + e.changeX));
      y.value = Math.min(h, Math.max(0, y.value + e.changeY));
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
            position: "absolute", left: 0, top: 0, width: ELEMENT_SIZE, height: ELEMENT_SIZE, borderRadius: 12,
            borderWidth: selected ? 1.5 : 0, borderStyle: "dashed", borderColor: colors.text_primary,
          },
          style,
        ]}
      />
    </GestureDetector>
  );
}

export default function CreateYourTemple() {
  const { t } = useTranslation();
  const { colors, accent } = useTheme();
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
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [size]);

  // Restore the saved arrangement once the canvas size is known.
  useEffect(() => {
    if (!size || loaded.current) return;
    loaded.current = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        const data = raw ? (JSON.parse(raw) as SavedItem[]) : [];
        const valid = data.filter((d) => (ELEMENT_KINDS as readonly string[]).includes(d.kind)).slice(0, MAX_ITEMS);
        if (valid.length > 0) setItems(valid.map((d) => makeItem(d.kind, d.nx * size.w, d.ny * size.h, d.scale)));
      } catch {
        // unreadable storage: start with an empty temple
      }
    })();
  }, [size]);

  const add = (kind: ElementKind) => {
    if (!size) return;
    if (items.length >= MAX_ITEMS) { setNotice(t("temple.limit", { n: MAX_ITEMS })); return; }
    setNotice(null);
    // Stagger new items a little so they do not stack exactly on top of each other.
    const offset = (items.length % 5) * 14 - 28;
    const item = makeItem(kind, size.w / 2 + offset, size.h * 0.55 + offset, 1);
    const next = [...items, item];
    setItems(next);
    setSelectedId(item.id);
    save(next);
  };

  const selected = items.find((i) => i.id === selectedId) ?? null;

  const resize = (factor: number) => {
    if (!selected) return;
    selected.scale.value = Math.min(MAX_SCALE, Math.max(MIN_SCALE, selected.scale.value * factor));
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
      pinchTarget.value = Math.min(MAX_SCALE, Math.max(MIN_SCALE, pinchTarget.value * e.scaleChange));
    },
    onFinalize: () => {
      "worklet";
      scheduleOnRN(save);
    },
  });

  const iconButton = (name: React.ComponentProps<typeof Ionicons>["name"], label: string, onPress: () => void, enabled: boolean) => (
    <PressableScale
      onPress={onPress}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        flex: 1, minHeight: 48, borderRadius: tokens.radius.button, borderWidth: 1, borderColor: colors.border_default,
        backgroundColor: colors.bg_surface, alignItems: "center", justifyContent: "center", gap: 2, opacity: enabled ? 1 : 0.4,
      }}
    >
      <Ionicons name={name} size={18} color={colors.text_primary} />
      <AppText variant="caption" tone="secondary">{label}</AppText>
    </PressableScale>
  );

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <ScreenHeader title={t("temple.title")} right={<MockBadge />} />
      <ScrollView contentContainerStyle={{ padding: S.md, paddingTop: S.sm, gap: S.md, paddingBottom: S.xl }}>
        {/* The share card: canvas plus the official footer. */}
        <View style={{
          borderRadius: tokens.radius.card, borderWidth: 1, borderColor: colors.border_default,
          backgroundColor: colors.bg_surface, overflow: "hidden",
        }}>
          <GestureDetector gesture={pinch}>
            <View
              style={{ width: "100%", aspectRatio: 4 / 5 }}
              onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
            >
              {size && (
                <>
                  <Canvas style={{ width: size.w, height: size.h }}>
                    <Backdrop width={size.w} height={size.h} />
                    {items.map((item) => <ItemDrawing key={item.id} item={item} />)}
                  </Canvas>
                  {/* Tapping empty space clears the selection. */}
                  <Pressable style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }} onPress={() => setSelectedId(null)} />
                  {items.map((item) => (
                    <ItemHandle
                      key={item.id}
                      item={item}
                      selected={item.id === selectedId}
                      bounds={size}
                      onSelect={setSelectedId}
                      onSettle={save}
                    />
                  ))}
                </>
              )}
            </View>
          </GestureDetector>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: S.sm, padding: S.sm }}>
            <Logo size={24} />
            <AppText variant="caption" tone="muted" script="en">
              Booked via Mo Deula (<AppText variant="caption" tone="muted" script="or">ମୋ ଦେଉଳ</AppText>)
            </AppText>
          </View>
        </View>

        <AppText variant="caption" tone="secondary" style={{ textAlign: "center" }}>{t("temple.hint")}</AppText>

        {/* Tray of bundled elements */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
          {ELEMENT_KINDS.map((kind) => (
            <PressableScale
              key={kind}
              onPress={() => add(kind)}
              accessibilityRole="button"
              accessibilityLabel={t(`temple.items.${kind}`)}
              style={{
                width: "31%", flexGrow: 1, alignItems: "center", gap: 2, paddingVertical: S.sm,
                borderRadius: tokens.radius.button, borderWidth: 1,
                borderColor: accent.accent_border, backgroundColor: accent.accent_soft_bg,
              }}
            >
              <Canvas style={{ width: 48, height: 48 }}>
                <Group transform={[{ translateX: 24 }, { translateY: 24 }, { scale: 0.44 }]}>
                  <ElementArt kind={kind} />
                </Group>
              </Canvas>
              <AppText variant="caption" tone="secondary">{t(`temple.items.${kind}`)}</AppText>
            </PressableScale>
          ))}
        </View>

        {/* Button alternatives to the pinch gesture, plus remove / clear */}
        <View style={{ flexDirection: "row", gap: S.sm }}>
          {iconButton("remove-circle-outline", t("temple.smaller"), () => resize(1 / 1.2), !!selected)}
          {iconButton("add-circle-outline", t("temple.bigger"), () => resize(1.2), !!selected)}
          {iconButton("trash-outline", t("temple.remove"), remove, !!selected)}
          {iconButton("refresh-outline", t("temple.clear"), clear, items.length > 0)}
        </View>

        {!!notice && <AppText variant="caption" tone="secondary" style={{ textAlign: "center" }}>{notice}</AppText>}
        <Button label={t("temple.save")} onPress={() => setNotice(t("temple.saveMock"))} />
      </ScrollView>
    </SafeAreaView>
  );
}
