import { useLoader } from "@react-three/fiber/native";
import React, { Suspense, useMemo } from "react";
import { DoubleSide, TextureLoader, type Texture } from "three";
import { tokens } from "@modeula/ui-tokens";
import type { PlacedItem } from "../data/items";

/**
 * Placeholder 3D items built from simple shapes. Each is modelled inside a
 * 1 x 1 x 1 box with its base on y = 0, so the scene can scale any of them to
 * fit a slot. Replace with real models (GLB files) when artwork is available.
 */
const I = tokens.illustration;
const M = tokens.mandir;
const SEG = 20; // curve smoothness: low enough for budget phones
const TAU = Math.PI * 2;

const Idol = React.memo(function Idol() {
  return (
    <group>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.3, 0.34, 0.08, SEG]} />
        <meshStandardMaterial color={I.pedestal} metalness={0.4} roughness={0.5} />
      </mesh>
      {/* Halo arch behind the figure */}
      <mesh position={[0, 0.42, -0.08]}>
        <torusGeometry args={[0.36, 0.035, 8, SEG, Math.PI]} />
        <meshStandardMaterial color={I.gold_light} metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.3, 0]} scale={[1, 1.25, 0.85]}>
        <sphereGeometry args={[0.2, SEG, 12]} />
        <meshStandardMaterial color={I.maroon} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.63, 0]}>
        <sphereGeometry args={[0.11, SEG, 12]} />
        <meshStandardMaterial color={I.maroon} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <coneGeometry args={[0.09, 0.16, SEG]} />
        <meshStandardMaterial color={I.gold} metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
});

const Diya = React.memo(function Diya() {
  return (
    <group>
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI, 0, 0]}>
        <sphereGeometry args={[0.3, SEG, 10, 0, TAU, 0, Math.PI / 2]} />
        <meshStandardMaterial color={I.terracotta} roughness={0.85} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.3, 0.025, 8, SEG]} />
        <meshStandardMaterial color={I.terracotta_dark} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <coneGeometry args={[0.07, 0.28, SEG]} />
        <meshStandardMaterial color={I.flame} emissive={I.flame} emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.045, 12, 8]} />
        <meshStandardMaterial color={I.flame_core} emissive={I.flame_core} emissiveIntensity={1.6} />
      </mesh>
    </group>
  );
});

const Bell = React.memo(function Bell() {
  return (
    <group>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.04, SEG]} />
        <meshStandardMaterial color={I.brass_dark} metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.09, 0.3, 0.5, SEG]} />
        <meshStandardMaterial color={I.brass} metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <sphereGeometry args={[0.1, SEG, 10]} />
        <meshStandardMaterial color={I.brass_light} metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.76, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.24, 10]} />
        <meshStandardMaterial color={I.brass_dark} metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <sphereGeometry args={[0.06, 12, 8]} />
        <meshStandardMaterial color={I.brass} metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
});

const LEAVES = [0, 1, 2, 3, 4].map((i) => (i / 5) * TAU);

const Kalash = React.memo(function Kalash() {
  return (
    <group>
      <mesh position={[0, 0.28, 0]} scale={[1, 0.9, 1]}>
        <sphereGeometry args={[0.3, SEG, 14]} />
        <meshStandardMaterial color={I.copper} metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.57, 0]}>
        <cylinderGeometry args={[0.17, 0.13, 0.1, SEG]} />
        <meshStandardMaterial color={I.copper_dark} metalness={0.6} roughness={0.35} />
      </mesh>
      {LEAVES.map((a) => (
        <mesh key={a} position={[Math.sin(a) * 0.16, 0.7, Math.cos(a) * 0.16]} rotation={[Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7]}>
          <coneGeometry args={[0.06, 0.3, 8]} />
          <meshStandardMaterial color={I.leaf} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.76, 0]}>
        <sphereGeometry args={[0.13, SEG, 10]} />
        <meshStandardMaterial color={I.coconut} roughness={0.9} />
      </mesh>
    </group>
  );
});

const PETAL_COLOURS = [I.marigold, I.vermilion, I.yellow];
const BLOOMS = [
  { x: 0, z: 0, y: 0.13 },
  ...[0, 1, 2, 3, 4, 5].map((i) => ({ x: Math.sin((i / 6) * TAU) * 0.2, z: Math.cos((i / 6) * TAU) * 0.2, y: 0.09 })),
];

const Flowers = React.memo(function Flowers() {
  return (
    <group>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.36, 0.32, 0.04, SEG]} />
        <meshStandardMaterial color={I.brass} metalness={0.7} roughness={0.3} />
      </mesh>
      {BLOOMS.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, b.z]} scale={[1, 0.7, 1]}>
          <sphereGeometry args={[0.1, 12, 8]} />
          <meshStandardMaterial color={PETAL_COLOURS[i % PETAL_COLOURS.length]} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
});

const FRAME_W = 0.74;
const FRAME_H = 0.92;
const PHOTO_W = 0.62;
const PHOTO_H = 0.8;
const LEAN = -0.14; // frames lean back slightly, as they do on a real shelf

/** Crops the picture to the frame's shape from its centre, without stretching it. */
function useCoverTexture(uri: string): Texture {
  const loaded = useLoader(TextureLoader, uri) as Texture;
  return useMemo(() => {
    const texture = loaded.clone();
    const image = loaded.image as { width?: number; height?: number } | undefined;
    const imageAspect = image?.width && image?.height ? image.width / image.height : PHOTO_W / PHOTO_H;
    const frameAspect = PHOTO_W / PHOTO_H;
    if (imageAspect > frameAspect) {
      texture.repeat.set(frameAspect / imageAspect, 1);
      texture.offset.set((1 - frameAspect / imageAspect) / 2, 0);
    } else {
      texture.repeat.set(1, imageAspect / frameAspect);
      texture.offset.set(0, (1 - imageAspect / frameAspect) / 2);
    }
    texture.needsUpdate = true;
    return texture;
  }, [loaded]);
}

function Picture({ uri }: { uri: string }) {
  const texture = useCoverTexture(uri);
  return (
    <mesh position={[0, 0, 0.026]}>
      <planeGeometry args={[PHOTO_W, PHOTO_H]} />
      {/* Unlit, so the photo keeps its own colours */}
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

const PhotoFrame = React.memo(function PhotoFrame({ uri }: { uri?: string }) {
  return (
    <group position={[0, FRAME_H / 2, 0]} rotation={[LEAN, 0, 0]}>
      <mesh>
        <boxGeometry args={[FRAME_W, FRAME_H, 0.04]} />
        <meshStandardMaterial color={M.frame} metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[PHOTO_W, PHOTO_H]} />
        <meshStandardMaterial color={M.photo_mat} roughness={0.9} />
      </mesh>
      {uri && (
        // The mat shows until the photo has loaded
        <Suspense fallback={null}>
          <Picture uri={uri} />
        </Suspense>
      )}
    </group>
  );
});

/** The 3D model for a placed item. */
export const ItemModel = React.memo(function ItemModel({ item }: { item: PlacedItem }) {
  switch (item.kind) {
    case "idol": return <Idol />;
    case "diya": return <Diya />;
    case "bell": return <Bell />;
    case "kalash": return <Kalash />;
    case "flowers": return <Flowers />;
    case "photo": return <PhotoFrame uri={item.photoUri} />;
  }
});
