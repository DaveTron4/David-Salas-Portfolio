import type { RootState } from "@react-three/fiber";
import * as THREE from "three";
import { cds } from "./cds";

/** 1 unit is about 10 cm, so parts keep real-world proportions. */
export const CASE_W = 1.42;
export const CASE_H = 1.25;
export const CASE_T = 0.1;

export const SLOTS = 7;
export const PITCH = 0.2;
export const MODULE_H = SLOTS * PITCH + 0.14;
export const MODULES = Math.ceil(cds.length / SLOTS);
export const BAY_X = -0.175;
export const BUTTON_X = 0.71;
export const FRONT = 0.8;
export const EJECT = 1.05;
export const FEET = 0.05;

export const WALL_Z = -2.4;
/** Baseline and capital height of the name on the wall. */
export const NAME_Y = 6.75;
export const NAME_CAP = 1.1;
/** The walnut top of the music station is at y = 0. */
export const FLOOR_Y = -7;
/** Width shared by the wall and floor, how far they reach up and out, and the middle of both. */
export const ROOM_W = 96;
export const ROOM_X = 26;
export const WALL_H = 22;
export const FLOOR_D = 50;

/** Middle of each bulb hanging above the name. */
export const CEILING_LAMPS = {
  wide: [new THREE.Vector3(-3.7, 8.45, -0.6), new THREE.Vector3(0.35, 8.8, -0.9), new THREE.Vector3(3.9, 8.55, -0.5)],
  stacked: [new THREE.Vector3(-1.15, 9.75, -0.6), new THREE.Vector3(1.05, 10.2, -0.9)],
};

const UP = new THREE.Vector3(0, 1, 0);
export const TOWER_POS = new THREE.Vector3(1.62, FEET, 0);
/** Turned so ejected trays move away from the button column. */
export const TOWER_YAW = -0.34;
export const TOWER_Q = new THREE.Quaternion().setFromAxisAngle(UP, TOWER_YAW);

export const PLAYER_POS = new THREE.Vector3(-1.85, 0, 0);
export const PLAYER_YAW = 0.34;
export const PLAYER_Q = new THREE.Quaternion().setFromAxisAngle(UP, PLAYER_YAW);

/** Where a disc sits in the player, and the point above it where loading starts. */
export const DISC_WELL = new THREE.Vector3(0, 1.66, 0.12);
const inWorld = (v: THREE.Vector3) => v.clone().applyQuaternion(PLAYER_Q).add(PLAYER_POS);
export const DISC_LOADED = inWorld(DISC_WELL);
export const DISC_ABOVE = inWorld(DISC_WELL.clone().add(new THREE.Vector3(0, 1.32, 0)));

/** Lays an upright case flat with its spine facing the front of the tower. */
const LIE_FLAT = new THREE.Quaternion()
  .setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2))
  .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)))
  .invert();
export const HOME_Q = TOWER_Q.clone().multiply(LIE_FLAT);

export const slotY = (i: number) =>
  (MODULES - 1 - Math.floor(i / SLOTS)) * MODULE_H + 0.07 + (SLOTS - 1 - (i % SLOTS) + 0.5) * PITCH;

export const smooth = (t: number) => t * t * (3 - 2 * t);
export const approach = (from: number, to: number, step: number) =>
  from < to ? Math.min(to, from + step) : Math.max(to, from - step);

/** Seconds since the last frame, ignoring the gap after the scene was idle. */
export const frameStep = (delta: number, reducedMotion: boolean) =>
  reducedMotion ? 1000 : Math.min(delta, 0.05);

export type Zone = "name" | "station" | "lockers" | "desk";
/** Shadow-casting lights by the part of the room they cover. */
const shadows: Record<Zone, Set<THREE.LightShadow>> = { name: new Set(), station: new Set(), lockers: new Set(), desk: new Set() };

/** Ref for a light whose shadows are only drawn again when something in its zone moves. */
export const shadowIn = (zone: Zone) => (light: THREE.SpotLight | THREE.PointLight | null) => {
  if (!light) return;
  const { shadow } = light;
  shadow.autoUpdate = false;
  shadow.needsUpdate = true;
  shadows[zone].add(shadow);
  return () => {
    shadows[zone].delete(shadow);
  };
};

/** Something other than the camera changed: draw again, with fresh shadows in that zone. */
export const moved = ({ gl, invalidate }: Pick<RootState, "gl" | "invalidate">, zone?: Zone) => {
  for (const [name, set] of Object.entries(shadows))
    if (!zone || name === zone) set.forEach((shadow) => (shadow.needsUpdate = true));
  gl.shadowMap.needsUpdate = true;
  invalidate();
};

export const setCursor = (cursor: string) => {
  document.body.style.cursor = cursor;
};

/* Tall lockers to the right of the station, each split into an upper and a lower door. */
export const LOCKERS_X = 9.4;
export const LOCKER_W = 2.6;
export const LOCKER_H = 7.1;
export const LOCKER_D = 2.9;
export const LOCKER_BASE = 0.3;
export const LOCKER_COLUMNS = 4;
export const LOCKER_FRONT = WALL_Z + LOCKER_D + 0.1;
/** Middle of each door: upper row first, left to right. */
export const LOCKER_CELLS = Array.from(
  { length: LOCKER_COLUMNS * 2 },
  (_, i) =>
    new THREE.Vector3(
      LOCKERS_X + ((i % LOCKER_COLUMNS) + 0.5) * LOCKER_W,
      FLOOR_Y + LOCKER_BASE + LOCKER_H * (i < LOCKER_COLUMNS ? 1.5 : 0.5),
      LOCKER_FRONT,
    ),
);

/* Past the lockers: a corkboard over a sideboard, then the desk. Both stand with their tops at y = 0. */
export const BOARD = { x: 30.8, y: 5.35, w: 6.4, h: 3.5 };
export const DESK_X = 43.5;
/** Foot of the black desk lamp, and the bulb in its head. */
export const DESK_LAMP = new THREE.Vector3(DESK_X + 5.75, 0, -0.5);
export const DESK_LAMP_BULB = DESK_LAMP.clone().add(new THREE.Vector3(-1.2, 3.65, 0.45));
/** Middle of the glass lamp on the top shelf, and of the light strip behind the monitor. */
export const SHELF_LAMP = new THREE.Vector3(DESK_X + 0.55, 8.55, WALL_Z + 0.9);
export const BACKLIGHT = new THREE.Vector3(DESK_X, 3.3, WALL_Z + 0.85);
/** Rail of spotlights in front of the corkboard. */
export const TRACK = { y: 10.6, z: 4 };
