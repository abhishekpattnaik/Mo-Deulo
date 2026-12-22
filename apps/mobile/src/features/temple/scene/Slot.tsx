import type { ThreeEvent } from "@react-three/fiber/native";
import React, { useCallback } from "react";
import { tokens } from "@modeula/ui-tokens";
import { MANDIR } from "@/config";
import type { PlacedItem } from "../data/items";
import { ItemModel } from "./Models";

const M = tokens.mandir;
const { width: W, depth: D, shelfSpacing: H, boardThickness: T, pillarWidth: P, slotsPerShelf: N } = MANDIR;

/** Usable width between the pillars, split evenly into slots. */
const INNER = W - P * 2;
export const SLOT_WIDTH = INNER / N;
const ITEM_SIZE = Math.min(SLOT_WIDTH, H - T) * MANDIR.itemFill;
const MARKER_RADIUS = SLOT_WIDTH * 0.2;
const MARKER_TUBE = 0.012;
const SELECTED_TUBE = 0.022;
const MARKER_LIFT = 0.006; // just above the board, to avoid flicker
const HIT_HEIGHT = (H - T) * 0.96;

interface Props {
  id: string;
  shelf: number;
  index: number;
  item?: PlacedItem;
  selected: boolean;
  onSelect: (id: string) => void;
}

/** One place on a shelf: the item if there is one, a marker ring, and a tap target. */
export const Slot = React.memo(function Slot({ id, shelf, index, item, selected, onSelect }: Props) {
  const x = -INNER / 2 + SLOT_WIDTH * (index + 0.5);
  const y = shelf * H + T;
  const z = D * MANDIR.itemDepthOffset;

  const press = useCallback((e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation(); // only the nearest slot under the finger responds
    onSelect(id);
  }, [id, onSelect]);

  return (
    <group position={[x, y, z]}>
      {item && (
        <group scale={ITEM_SIZE}>
          <ItemModel item={item} />
        </group>
      )}
      {/* Marker: faint on an empty place, bold on the selected one */}
      {(selected || !item) && (
        <mesh position={[0, MARKER_LIFT, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[selected ? SLOT_WIDTH * 0.34 : MARKER_RADIUS, selected ? SELECTED_TUBE : MARKER_TUBE, 8, 32]} />
          <meshBasicMaterial color={selected ? M.marker_selected : M.marker} transparent opacity={selected ? 1 : 0.55} toneMapped={false} />
        </mesh>
      )}
      {/* Invisible box that makes the whole place easy to tap */}
      <mesh position={[0, HIT_HEIGHT / 2, 0]} onClick={press}>
        <boxGeometry args={[SLOT_WIDTH * 0.96, HIT_HEIGHT, D * 0.8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
});
