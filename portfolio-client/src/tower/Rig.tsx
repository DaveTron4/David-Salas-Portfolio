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

/** Parts of the canvas the page covers, in pixels. */
export interface Inset {
  right: number;
  bottom: number;
  /** Height of the bar of links. */
  top: number;
}

/** Sections a jump runs between. */
export interface Flight {
  from: number;
  to: number;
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
  flight,
  inset,
  stacked,
  openJob,
  reducedMotion,
}: {
  /** 0 at the name, 1 at the tower, 2 at the lockers, 3 at the corkboard, 4 at the desk. */
  progress: RefObject<number>;
  flight: RefObject<Flight | null>;
  inset: Inset;
  stacked: boolean;
  /** Locker to move in on. */
  openJob: number | null;
  reducedMotion: boolean;
}) {
  const { scene, size, invalidate } = useThree();
  const { width, height } = size;

  const { shots, closeUps } = useMemo(() => {
    const aspect = (width - inset.right) / (height - inset.bottom - inset.top);
    // Back up until the given area fits in the part of the screen beside the panel.
    const facing = (center: THREE.Vector3, w: number, h: number, offset: [number, number]): Shot => ({
      target: center,
      position: center.clone().add(new THREE.Vector3(offset[0], offset[1], Math.max(h, w / aspect) / (2 * HALF))),
    });
    const phone = inset.bottom > 0;

    // The name and its lamps fill the top; below them the wall stays free for the text.
    const introAspect = width / (height - inset.top);
    const introHeight = stacked ? Math.max(4.9 / introAspect, 9.4) : Math.max(14.8 / introAspect, 9.8);
    const introTarget = new THREE.Vector3(0, NAME_Y + 3.3 - introHeight / 2, WALL_Z);
    const intro = { target: introTarget, position: introTarget.clone().add(new THREE.Vector3(0, -0.5, introHeight / (2 * HALF))) };

    // On phones only the tower and player fit; the rest of the station passes by on the way.
    const station = phone ? facing(new THREE.Vector3(0, 1.3, 0), 5.9, 5.4, [0, 2]) : facing(new THREE.Vector3(-0.5, 1.1, 0), 10.6, 8.4, [0, 2.4]);
    const bankWidth = LOCKER_COLUMNS * LOCKER_W;
    const lockers = facing(new THREE.Vector3(LOCKERS_X + bankWidth / 2 + 0.2, phone ? -0.4 : 0.3, LOCKER_FRONT), bankWidth + (phone ? 0.8 : 1.6), phone ? 13.2 : 14.8, [-4.5, 1.2]);
    const about = facing(new THREE.Vector3(BOARD.x, BOARD.y - (phone ? 0 : 0.6), WALL_Z), BOARD.w + (phone ? 0.7 : 4.6), phone ? 5.4 : 8, [-1.4, -0.4]);
    const contact = phone ? facing(new THREE.Vector3(DESK_X, 3.6, 0), 11.4, 9.6, [0.4, 3.4]) : facing(new THREE.Vector3(DESK_X + 0.2, 3.7, 0), 17, 13, [-0.8, 4]);
    return {
      shots: [intro, station, lockers, about, contact],
      // Off to the left, where the notes on the open door are.
      closeUps: LOCKER_CELLS.map((cell) => facing(cell.clone().add(new THREE.Vector3(-1.4, 0, 0.4)), 6.1, 6.7, [0.5, 0.4])),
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

    const at = progress.current;
    const direct = flight.current;
    const leg = direct ? Math.min(direct.from, direct.to) : Math.min(Math.floor(at), shots.length - 2);
    const end = direct ? Math.max(direct.from, direct.to) : leg + 1;
    const p = smooth(THREE.MathUtils.clamp((at - leg) / (end - leg), 0, 1));
    const [from, to] = [shots[leg], shots[end]];
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.lerpVectors(from.position, to.position, p);
    target.lerpVectors(from.target, to.target, p);
    if (z.t > 0) {
      const amount = smooth(z.t) * smooth(Math.max(0, 1 - Math.abs(at - 2)));
      const travel = smooth(z.travel);
      const [a, b] = [closeUps[z.from], closeUps[z.to]];
      cam.position.lerp(near.lerpVectors(a.position, b.position, travel), amount);
      target.lerp(near.lerpVectors(a.target, b.target, travel), amount);
    }
    cam.lookAt(target);
    // Center the picture in the area the panel leaves free.
    const covered = leg === 0 ? p : 1;
    cam.setViewOffset(width - inset.right * covered, height - inset.bottom * covered - inset.top, 0, -inset.top, width, height);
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
