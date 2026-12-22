import { useLayoutEffect, useMemo, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ENVIRONMENT_ROTATION, kit } from "./kit";
import { NAME_CAP, NAME_Y, smooth, WALL_Z } from "./layout";

/** Part of the canvas the side panel covers, in pixels. */
export interface Inset {
  right: number;
  bottom: number;
}

const HALF_FOV = 12;
const HALF = Math.tan(THREE.MathUtils.degToRad(HALF_FOV));
export const FOV = HALF_FOV * 2;

/** Moves the camera from the name on the wall down to the shelf as the page scrolls. */
export default function Rig({
  progress,
  inset,
  stacked,
}: {
  /** 0 at the top of the page, 1 at the tower. */
  progress: RefObject<number>;
  inset: Inset;
  stacked: boolean;
}) {
  const { scene, size, invalidate } = useThree();
  const { width, height } = size;

  const shots = useMemo(() => {
    const introAspect = width / height;
    const introHeight = Math.max((stacked ? 4.3 : 8.7) / introAspect, 4.4);
    const nameCenter = NAME_Y + (stacked ? NAME_CAP * 1.08 : NAME_CAP / 2);
    // Raise the name above the card, but keep clear wall over it.
    const lift = Math.min(introHeight * (stacked ? 0.27 : 0.2), introHeight / 2 - NAME_CAP * (stacked ? 1.7 : 1));
    const introTarget = new THREE.Vector3(0, nameCenter - lift, WALL_Z);
    // Slightly to the side and below, so the thickness of the letters shows.
    const introCamera = introTarget.clone().add(new THREE.Vector3(1.3, -0.7, introHeight / (2 * HALF)));

    const towerAspect = (width - inset.right) / (height - inset.bottom);
    const towerDistance = Math.max(4.3 / (2 * HALF), 5.5 / (2 * HALF * towerAspect)) + 1;
    const towerTarget = new THREE.Vector3(0, 1.6, 0);
    const towerCamera = new THREE.Vector3(0, 1.6 + towerDistance * 0.12, towerDistance);
    return { introTarget, introCamera, towerTarget, towerCamera };
  }, [width, height, inset, stacked]);

  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    const p = smooth(progress.current);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.lerpVectors(shots.introCamera, shots.towerCamera, p);
    cam.lookAt(target.lerpVectors(shots.introTarget, shots.towerTarget, p));
    // Center the picture in the area the panel leaves free.
    cam.setViewOffset(width - inset.right * p, height - inset.bottom * p, 0, 0, width, height);
    cam.updateMatrixWorld();
  });

  useLayoutEffect(() => invalidate(), [shots, invalidate]);
  useLayoutEffect(() => {
    scene.environment = kit.environment;
    scene.environmentIntensity = 0.8;
    scene.environmentRotation.copy(ENVIRONMENT_ROTATION);
    invalidate();
  }, [scene, invalidate]);
  return null;
}
