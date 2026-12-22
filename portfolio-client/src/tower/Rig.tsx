import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ENVIRONMENT_ROTATION, kit } from "./kit";
import {
  approach,
  BOARD,
  DESK_X,
  frameStep,
  LOCKER_CELLS,
  LOCKER_COLUMNS,
  LOCKER_FRONT,
  LOCKER_W,
  LOCKERS_X,
  NAME_Y,
  smooth,
  WALL_Z,
} from "./layout";

/** Part of the canvas the side panel covers, in pixels. */
export interface Inset {
  right: number;
  bottom: number;
}

const HALF_FOV = 12;
const HALF = Math.tan(THREE.MathUtils.degToRad(HALF_FOV));
export const FOV = HALF_FOV * 2;

interface Shot {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

/** Moves the camera as the page scrolls: down from the name to the station, across to the lockers and the corkboard, then down to the desk. */
export default function Rig({
  progress,
  inset,
  stacked,
  openJob,
  reducedMotion,
}: {
  /** 0 at the name, 1 at the tower, 2 at the lockers, 3 at the corkboard, 4 at the desk. */
  progress: RefObject<number>;
  inset: Inset;
  stacked: boolean;
  /** Locker to move in on. */
  openJob: number | null;
  reducedMotion: boolean;
}) {
  const { scene, size, invalidate } = useThree();
  const { width, height } = size;

  const { shots, closeUps } = useMemo(() => {
    const introAspect = width / height;
    const introHeight = Math.max((stacked ? 4.3 : 10) / introAspect, stacked ? 8.2 : 6.5);
    // The name stands just above the intro card, with the lamps hanging in the space over it.
    const below = THREE.MathUtils.clamp((stacked ? 385 : 350) / height, 0.36, 0.49);
    const introTarget = new THREE.Vector3(0, NAME_Y - 0.2 + (0.5 - below) * introHeight, WALL_Z);
    // Slightly to the side and below, so the thickness of the letters shows.
    const introCamera = introTarget.clone().add(new THREE.Vector3(1.3, -0.7, introHeight / (2 * HALF)));

    // Back up until the given area fits in the part of the screen beside the panel.
    const aspect = (width - inset.right) / (height - inset.bottom);
    const facing = (center: THREE.Vector3, w: number, h: number, offset: [number, number]): Shot => ({
      target: center,
      position: center
        .clone()
        .add(new THREE.Vector3(offset[0], offset[1], Math.max(h, w / aspect) / (2 * HALF))),
    });
    // On phones only the tower and player fit; the rest of the station passes by on the way.
    const station = inset.bottom
      ? facing(new THREE.Vector3(0, 1.3, 0), 5.9, 5.4, [0, 2])
      : facing(new THREE.Vector3(0, 1.05, 0), 9.2, 7.5, [0, 2.4]);
    const bankWidth = LOCKER_COLUMNS * LOCKER_W;
    const lockers = facing(
      new THREE.Vector3(LOCKERS_X + bankWidth / 2 + (inset.bottom ? 0 : 0.4), 0.75, LOCKER_FRONT),
      bankWidth + (inset.bottom ? 1.6 : 3),
      16.4,
      [-9, 1.5],
    );
    const about = facing(new THREE.Vector3(BOARD.x, BOARD.y - (inset.bottom ? 0.75 : 0.45), WALL_Z), BOARD.w + 0.7, inset.bottom ? 4.4 : 5.6, [-1.8, -0.6]);
    // On phones just the computer and the telephone fit.
    const contact = inset.bottom
      ? facing(new THREE.Vector3(DESK_X + 0.75, 1.35, 0), 6, 4.6, [1, 2.6])
      : facing(new THREE.Vector3(DESK_X - 0.1, 1.2, 0), 9, 5.6, [1.5, 3]);
    return {
      shots: [{ position: introCamera, target: introTarget }, station, lockers, about, contact],
      // Off to the left a little, to keep the swung-open door in view.
      closeUps: LOCKER_CELLS.map((cell) =>
        facing(cell.clone().add(new THREE.Vector3(-0.5, 0.2, 0)), 4.4, 5.3, [1.6, 0.8]),
      ),
    };
  }, [width, height, inset, stacked]);

  const target = useMemo(() => new THREE.Vector3(), []);
  const near = useMemo(() => new THREE.Vector3(), []);
  const zoom = useRef({ t: 0, from: 0, to: 0, travel: 1 });
  useFrame(({ camera, invalidate }, delta) => {
    const step = frameStep(delta, reducedMotion);
    const z = zoom.current;
    if (openJob !== null && openJob !== z.to) {
      // Slide across from the last locker, or start at this one when zoomed out.
      z.from = z.t > 0 ? z.to : openJob;
      z.to = openJob;
      z.travel = z.t > 0 ? 0 : 1;
    }
    const wanted = openJob === null ? 0 : 1;
    if (z.t !== wanted || z.travel < 1) {
      z.t = approach(z.t, wanted, step / 0.9);
      z.travel = approach(z.travel, 1, step / 0.9);
      invalidate();
    }

    const leg = Math.min(Math.floor(progress.current), shots.length - 2);
    const p = smooth(progress.current - leg);
    const [from, to] = [shots[leg], shots[leg + 1]];
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.lerpVectors(from.position, to.position, p);
    target.lerpVectors(from.target, to.target, p);
    if (z.t > 0) {
      const amount = smooth(z.t) * smooth(Math.max(0, 1 - Math.abs(progress.current - 2)));
      const travel = smooth(z.travel);
      const [a, b] = [closeUps[z.from], closeUps[z.to]];
      cam.position.lerp(near.lerpVectors(a.position, b.position, travel), amount);
      target.lerp(near.lerpVectors(a.target, b.target, travel), amount);
    }
    cam.lookAt(target);
    // Center the picture in the area the panel leaves free.
    const covered = leg === 0 ? p : 1;
    cam.setViewOffset(width - inset.right * covered, height - inset.bottom * covered, 0, 0, width, height);
    cam.updateMatrixWorld();
  });

  useLayoutEffect(() => invalidate(), [shots, invalidate]);
  useLayoutEffect(() => {
    scene.environment = kit.environment;
    scene.environmentIntensity = 0.1;
    scene.environmentRotation.copy(ENVIRONMENT_ROTATION);
    invalidate();
  }, [scene, invalidate]);
  return null;
}
