import { useThree } from "@react-three/fiber/native";
import React, { useCallback, useEffect, type MutableRefObject } from "react";
import type { PerspectiveCamera } from "three";
import { MANDIR } from "@/config";

const CAM = MANDIR.camera;
const DEG = Math.PI / 180;

/** Where the camera is, relative to the point it looks at. Changed by gestures. */
export interface Orbit { azimuth: number; polar: number; zoom: number }
export const defaultOrbit = (): Orbit => ({ azimuth: 0, polar: CAM.defaultPolar, zoom: 1 });
export const clampOrbit = (o: Orbit): Orbit => ({
  azimuth: Math.min(CAM.maxAzimuth, Math.max(-CAM.maxAzimuth, o.azimuth)),
  polar: Math.min(CAM.maxPolar, Math.max(CAM.minPolar, o.polar)),
  zoom: Math.min(CAM.maxZoom, Math.max(CAM.minZoom, o.zoom)),
});

interface Props {
  orbit: MutableRefObject<Orbit>;
  /** Size of the thing to keep in view. */
  subjectWidth: number;
  subjectHeight: number;
  /** Receives a function that re-applies the orbit and redraws one frame. */
  register: (apply: () => void) => void;
}

/**
 * Positions the camera from the orbit values. The scene draws on demand, so
 * `apply` also asks for exactly one new frame.
 */
export function CameraRig({ orbit, subjectWidth, subjectHeight, register }: Props) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));

  const apply = useCallback(() => {
    const { azimuth, polar, zoom } = orbit.current;
    // Distance at which the whole subject fits, both in height and in width.
    const half = Math.tan((CAM.fov * DEG) / 2);
    const fit = Math.max(subjectHeight / 2 / half, subjectWidth / 2 / (half * aspect)) * CAM.fitMargin;
    const radius = fit / zoom;
    camera.position.set(
      radius * Math.sin(polar) * Math.sin(azimuth),
      radius * Math.cos(polar),
      radius * Math.sin(polar) * Math.cos(azimuth),
    );
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, aspect, orbit, subjectWidth, subjectHeight]);

  useEffect(() => {
    register(apply);
    apply();
  }, [apply, register]);

  return null;
}
