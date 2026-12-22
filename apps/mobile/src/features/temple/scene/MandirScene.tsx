import "../three/setup";
import { Canvas } from "@react-three/fiber/native";
import React, { useCallback, useMemo, useRef } from "react";
import { View } from "react-native";
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { tokens } from "@modeula/ui-tokens";
import { MANDIR } from "@/config";
import { slotId, type MandirLayout } from "../data/items";
import { Cabinet, cabinetHeight, ROOF_HEIGHT } from "./Cabinet";
import { CameraRig, clampOrbit, defaultOrbit, type Orbit } from "./CameraRig";
import { Slot } from "./Slot";

const M = tokens.mandir;
const CAM = MANDIR.camera;
const LIGHT = MANDIR.light;
const CAMERA_PROPS = { fov: CAM.fov, near: CAM.near, far: CAM.far, position: [0, 0, 6] as [number, number, number] };
const FILL = { flex: 1 } as const;

export interface MandirSceneHandle { resetView: () => void }

interface Props {
  layout: MandirLayout;
  selected: string | null;
  onSelect: (id: string | null) => void;
  handle?: React.MutableRefObject<MandirSceneHandle | null>;
}

/**
 * The 3D mandir. Drag to look around and pinch to zoom; tap a place to select
 * it. Frames are drawn on demand (only when something changes), which keeps
 * the phone cool and the battery use low.
 */
export const MandirScene = React.memo(function MandirScene({ layout, selected, onSelect, handle }: Props) {
  const orbit = useRef<Orbit>(defaultOrbit());
  const applyRef = useRef<() => void>(() => {});
  const register = useCallback((apply: () => void) => { applyRef.current = apply; }, []);

  const rotate = useCallback((dx: number, dy: number) => {
    const o = orbit.current;
    orbit.current = clampOrbit({ ...o, azimuth: o.azimuth - dx * CAM.orbitSpeed, polar: o.polar - dy * CAM.orbitSpeed });
    applyRef.current();
  }, []);
  const zoomBy = useCallback((factor: number) => {
    orbit.current = clampOrbit({ ...orbit.current, zoom: orbit.current.zoom * factor });
    applyRef.current();
  }, []);

  if (handle) {
    handle.current = { resetView: () => { orbit.current = defaultOrbit(); applyRef.current(); } };
  }

  const pan = usePanGesture({
    maxPointers: 1,
    minDistance: CAM.dragActivate, // shorter moves stay taps, so places remain selectable
    onUpdate: (e) => {
      "worklet";
      scheduleOnRN(rotate, e.changeX, e.changeY);
    },
  });
  const pinch = usePinchGesture({
    onUpdate: (e) => {
      "worklet";
      scheduleOnRN(zoomBy, e.scaleChange);
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch);

  const bodyHeight = cabinetHeight(layout.shelves);
  const totalHeight = bodyHeight + ROOF_HEIGHT;

  const slots = useMemo(() => {
    const out: { id: string; shelf: number; index: number }[] = [];
    for (let shelf = 0; shelf < layout.shelves; shelf++) {
      for (let index = 0; index < MANDIR.slotsPerShelf; index++) out.push({ id: slotId(shelf, index), shelf, index });
    }
    return out;
  }, [layout.shelves]);

  const clearSelection = useCallback(() => onSelect(null), [onSelect]);

  return (
    <GestureDetector gesture={gesture}>
      <View style={FILL} collapsable={false}>
        <Canvas frameloop="demand" camera={CAMERA_PROPS} onPointerMissed={clearSelection}>
          <color attach="background" args={[M.backdrop]} />
          <ambientLight intensity={LIGHT.ambient} />
          <directionalLight position={[...LIGHT.keyPosition]} intensity={LIGHT.key} />
          {/* Warm glow from inside the cabinet, like lamp light */}
          <pointLight position={[0, 0, MANDIR.depth]} intensity={LIGHT.glow} color={M.glow} />
          <CameraRig orbit={orbit} subjectWidth={MANDIR.width} subjectHeight={totalHeight} register={register} />
          {/* Centre the cabinet on the origin so the camera orbits its middle */}
          <group position={[0, -totalHeight / 2, 0]}>
            <Cabinet shelves={layout.shelves} />
            {slots.map((s) => (
              <Slot
                key={s.id}
                id={s.id}
                shelf={s.shelf}
                index={s.index}
                item={layout.slots[s.id]}
                selected={selected === s.id}
                onSelect={onSelect}
              />
            ))}
          </group>
        </Canvas>
      </View>
    </GestureDetector>
  );
});
