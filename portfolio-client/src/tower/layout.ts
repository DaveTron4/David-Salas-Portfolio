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
/** Middle of the neon name on the wall. */
export const NAME_Y = 11.2;
/** The walnut top of the music station is at y = 0. */
export const FLOOR_Y = -7;
/** The room runs from its open left side to the wall past the desk. */
export const ROOM_LEFT = -26;
export const ROOM_RIGHT = 55.2;
/** Width shared by the wall and floor, how far they reach up and out, and the middle of both. */
export const ROOM_W = ROOM_RIGHT - ROOM_LEFT;
export const ROOM_X = (ROOM_RIGHT + ROOM_LEFT) / 2;
export const WALL_H = 27;
export const FLOOR_D = 50;

/** Middle of each bulb hanging above the name: one height, one depth, evenly spaced. */
const bulbs = (xs: number[], y: number) => xs.map((x) => new THREE.Vector3(x, y, -0.7));
export const CEILING_LAMPS = {
  wide: bulbs([-4.6, 0, 4.6], NAME_Y + 2.35),
  stacked: bulbs([-1.5, 1.5], NAME_Y + 2.75),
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

/** How far in front of the camera an open case is held, so that it fits. */
export function heldDistance({ fov, aspect }: THREE.PerspectiveCamera) {
  const halfV = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  return Math.max((CASE_W * 2) / 0.8 / (2 * halfV * aspect), CASE_H / 0.6 / (2 * halfV));
}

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

/** Arrow pointing back, shown wherever a click steps out of a close-up. */
const ARROW = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44"><path d="M20 7 5 22l15 15v-9h9c4 0 7 2 9 6 1-10-5-18-15-18h-3z" fill="#f0e6d6" stroke="#17110d" stroke-width="2.5" stroke-linejoin="round"/></svg>`,
);
export const BACK_CURSOR = `url("data:image/svg+xml,${ARROW}") 6 22, w-resize`;

/* Lockers to the right of the station, 62 cm tall each, stacked in two rows. */
export const LOCKERS_X = 10.2;
export const LOCKER_W = 2.9;
export const LOCKER_H = 6.2;
export const LOCKER_D = 3;
export const LOCKER_BASE = 0.35;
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
export const BOARD = { x: 32, y: 6, w: 8.6, h: 5 };
export const DESK_X = 46.6;
/** Half the width of the desk, which ends just before the end wall. */
export const DESK_HALF = 7.8;
/** Foot of the chrome desk lamp, and the bulb in its head. */
export const DESK_LAMP = new THREE.Vector3(DESK_X - 6.2, 0, -0.7);
export const DESK_LAMP_BULB = DESK_LAMP.clone().add(new THREE.Vector3(1.35, 3.35, 0.75));
/** Light strip behind the monitor, and the small light under the wall shelves. */
export const BACKLIGHT = new THREE.Vector3(DESK_X, 3.3, WALL_Z + 0.85);
export const SHELF_LIGHT = new THREE.Vector3(DESK_X + 4.4, 7.3, WALL_Z + 1);
/** Orange wall lamp beside the corkboard, and the leaded glass lamp on the sideboard. */
export const WALL_LAMP = new THREE.Vector3(BOARD.x + 5.6, 7.3, WALL_Z + 1.1);
export const TIFFANY = new THREE.Vector3(BOARD.x - 3.3, 0, -0.9);
/** Rail of spotlights in front of the corkboard. */
export const TRACK = { y: 11.6, z: 4 };

/** Where a cord leaves a plug in the upper or lower socket of an outlet at (x, y) on the wall. */
export const plugAt = (x: number, y: number, lower = false): [number, number, number] => [x, y + (lower ? -0.37 : 0.17), WALL_Z + 0.36];
