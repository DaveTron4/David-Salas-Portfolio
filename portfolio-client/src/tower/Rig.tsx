import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ENVIRONMENT_ROTATION, kit } from "./kit";
import { jobs } from "./jobs";
import { approach, frameStep, lockerBank, NAME_CAP, NAME_Y, smooth, WALL_Z } from "./layout";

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

/** Moves the camera down the wall as the page scrolls: name, shelf, lockers. */
export default function Rig({
  progress,
  inset,
  stacked,
  openJob,
  reducedMotion,
}: {
  /** 0 at the name, 1 at the tower, 2 at the lockers. */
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
    const introHeight = Math.max((stacked ? 4.3 : 8.7) / introAspect, 4.4);
    const nameCenter = NAME_Y + (stacked ? NAME_CAP * 1.08 : NAME_CAP / 2);
    // Raise the name above the card, but keep clear wall over it.
    const lift = Math.min(introHeight * (stacked ? 0.27 : 0.2), introHeight / 2 - NAME_CAP * (stacked ? 1.7 : 1));
    const introTarget = new THREE.Vector3(0, nameCenter - lift, WALL_Z);
    // Slightly to the side and below, so the thickness of the letters shows.
    const introCamera = introTarget.clone().add(new THREE.Vector3(1.3, -0.7, introHeight / (2 * HALF)));

    const towerAspect = (width - inset.right) / (height - inset.bottom);
    const introShot: Shot = { position: introCamera, target: introTarget };

    const towerDistance = Math.max(4.3 / (2 * HALF), 5.5 / (2 * HALF * towerAspect)) + 1;
    const towerTarget = new THREE.Vector3(0, 1.6, 0);
    const towerCamera = new THREE.Vector3(0, 1.6 + towerDistance * 0.12, towerDistance);
    const towerShot: Shot = { position: towerCamera, target: towerTarget };

    // Back up until the given area fits in the part of the screen beside the panel.
    const facing = (center: THREE.Vector3, w: number, h: number, offset: [number, number]): Shot => ({
      target: center,
      position: center
        .clone()
        .add(new THREE.Vector3(offset[0], offset[1], Math.max(h, w / towerAspect) / (2 * HALF))),
    });
    const bank = lockerBank(jobs.length, stacked);
    return {
      shots: [introShot, towerShot, facing(bank.center, bank.width + 0.7, bank.height + 0.9, [0.6, 0.7])],
      // Off to the left a little, to keep the swung-open door in view.
      closeUps: bank.cells.map((cell) =>
        facing(cell.clone().add(new THREE.Vector3(-0.25, 0, 0)), 3.3, 2.5, [0.7, 0.45]),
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
      const amount = smooth(z.t) * (leg === 1 ? p : 0);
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
    scene.environmentIntensity = 0.8;
    scene.environmentRotation.copy(ENVIRONMENT_ROTATION);
    invalidate();
  }, [scene, invalidate]);
  return null;
}
