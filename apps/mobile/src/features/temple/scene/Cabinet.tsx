import React from "react";
import { tokens } from "@modeula/ui-tokens";
import { MANDIR } from "@/config";

const M = tokens.mandir;
const I = tokens.illustration;
const { width: W, depth: D, shelfSpacing: H, boardThickness: T, pillarWidth: P } = MANDIR;

/** Stepped roof tiers as [width fraction, height]. */
const ROOF_TIERS = [[1.06, 0.1], [0.8, 0.12], [0.54, 0.14], [0.3, 0.16]] as const;
const BACK_THICKNESS = 0.04;
const FINIAL_RADIUS = 0.08;

/** Total height of the cabinet body (without the roof) for a number of shelves. */
export const cabinetHeight = (shelves: number) => shelves * H + T;

/** The wooden home-mandir cabinet: back panel, pillars, one board per shelf, and a stepped roof. */
export const Cabinet = React.memo(function Cabinet({ shelves }: { shelves: number }) {
  const height = cabinetHeight(shelves);
  let roofY = height;
  return (
    <group>
      {/* Back panel */}
      <mesh position={[0, height / 2, -D / 2 + BACK_THICKNESS / 2]}>
        <boxGeometry args={[W, height, BACK_THICKNESS]} />
        <meshStandardMaterial color={M.back_panel} roughness={0.9} />
      </mesh>
      {/* Side pillars */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (W / 2 - P / 2), height / 2, 0]}>
          <boxGeometry args={[P, height, D]} />
          <meshStandardMaterial color={M.wood_dark} roughness={0.7} />
        </mesh>
      ))}
      {/* Boards: one under each shelf, plus the top */}
      {Array.from({ length: shelves + 1 }, (_, i) => (
        <mesh key={i} position={[0, i * H + T / 2, 0]}>
          <boxGeometry args={[W, T, D]} />
          <meshStandardMaterial color={i === shelves ? M.wood_dark : M.wood} roughness={0.65} />
        </mesh>
      ))}
      {/* Stepped roof with a golden finial */}
      {ROOF_TIERS.map(([fraction, tierHeight], i) => {
        const y = roofY + tierHeight / 2;
        roofY += tierHeight;
        return (
          <mesh key={i} position={[0, y, 0]}>
            <boxGeometry args={[W * fraction, tierHeight, D * Math.min(1, fraction + 0.1)]} />
            <meshStandardMaterial color={i % 2 === 0 ? M.wood : M.wood_light} roughness={0.65} />
          </mesh>
        );
      })}
      <mesh position={[0, roofY + FINIAL_RADIUS, 0]}>
        <sphereGeometry args={[FINIAL_RADIUS, 16, 12]} />
        <meshStandardMaterial color={I.gold} metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
});

/** Height of the roof above the cabinet body, including the finial. */
export const ROOF_HEIGHT = ROOF_TIERS.reduce((sum, [, h]) => sum + h, 0) + FINIAL_RADIUS * 2;
