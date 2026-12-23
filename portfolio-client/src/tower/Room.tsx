import { memo, useMemo, type RefObject } from "react";
import * as THREE from "three";
import { kit } from "./kit";
import { BOARD, CEILING_LAMPS, FLOOR_D, FLOOR_Y, LOCKER_BASE, LOCKER_COLUMNS, LOCKER_H, LOCKER_W, LOCKERS_X, plugAt, ROOM_RIGHT, ROOM_W, ROOM_X, TRACK, WALL_H, WALL_Z } from "./layout";
import { Library } from "./Books";
import { Cord, Outlet } from "./Cords";
import Framed from "./Framed";
import { ArcLamp, MushroomLamp, Pendant, TrackLight } from "./Lamps";
import { lineUp } from "./library";
import Part from "./Part";
import Potted from "./Plants";
import Rei from "./Rei";
import { TubeShelf } from "./Shelves";
import TotoroLamp from "./TotoroLamp";
import TravelingLights from "./TravelingLights";

const HANG = WALL_Z + 0.07;
/** Right end and top of the lockers. */
const LOCKERS_END = LOCKERS_X + LOCKER_COLUMNS * LOCKER_W;
const LOCKERS_TOP = FLOOR_Y + LOCKER_BASE + LOCKER_H * 2;
const OVER_LOCKERS = [3, 8.4].map((x) => new THREE.Vector3(LOCKERS_X + x, LOCKERS_TOP + 3.6, 2.4));
const TRACK_HEADS = [-2.6, 0, 2.6].map((x): { x: number; aim: [number, number, number] } => ({ x: BOARD.x + x, aim: [BOARD.x + x * 0.9, 4, -1.5] }));
const MANGA = lineUp(["onepiece-1", "onepiece-5", "onepiece-21", "onepiece-37", "onepiece-59", "onepiece-77", "gto-1", "gto-2", "gto-3", "gto-4", "gto-5", "gto-6", "gto-7", "gto-8", "jojo3-1", "jojo3-3", "jojo3-7", "jojo4-1"], -1.85, 0.62, 0);

function Room({ stacked, progress }: { stacked: boolean; progress: RefObject<number> }) {
  // Phones get lighter shadows
  const detail = stacked ? 1024 : 2048;
  const endWall = useMemo(() => {
    // The concrete is scaled for the long wall; cut the picture down to keep its grain
    const geometry = new THREE.PlaneGeometry(FLOOR_D, WALL_H);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (FLOOR_D / ROOM_W));
    return geometry;
  }, []);
  return (
    <>
      {/* Just enough to keep the corners from going black. The lamps do the rest. */}
      <hemisphereLight args={["#ffcf9e", "#4a2d1a", 0.2]} />
      <TravelingLights progress={progress} stacked={stacked} detail={detail} />
      <mesh position={[ROOM_X, FLOOR_Y + WALL_H / 2, WALL_Z]} material={kit.concrete} receiveShadow>
        <planeGeometry args={[ROOM_W, WALL_H]} />
      </mesh>
      <mesh position={[ROOM_X, FLOOR_Y, WALL_Z + FLOOR_D / 2]} rotation-x={-Math.PI / 2} material={kit.floor} receiveShadow>
        <planeGeometry args={[ROOM_W, FLOOR_D]} />
      </mesh>
      <Part size={[ROOM_W, 0.55, 0.12]} bevel={0.02} position={[ROOM_X, FLOOR_Y + 0.27, WALL_Z + 0.06]} material={kit.blackSteel} />

      {/* The room ends here, just past the desk */}
      <group position-x={ROOM_RIGHT} rotation-y={-Math.PI / 2}>
        <mesh position={[WALL_Z + FLOOR_D / 2, FLOOR_Y + WALL_H / 2, 0]} geometry={endWall} material={kit.concrete} receiveShadow />
        <Part size={[FLOOR_D, 0.55, 0.12]} bevel={0.02} position={[WALL_Z + FLOOR_D / 2, FLOOR_Y + 0.27, 0.06]} material={kit.blackSteel} />
      </group>

      {CEILING_LAMPS[stacked ? "stacked" : "wide"].map((position) => (
        // Their light is in TravelingLights
        <Pendant key={position.x} position={position} />
      ))}
      {OVER_LOCKERS.map((position) => (
        <Pendant key={position.x} position={position} />
      ))}

      {/* Prints over the music station. On phones the introduction needs that wall. */}
      {!stacked && (
        <>
      <Framed art="station1" position={[-0.55, 7.55, HANG]} height={3.3} />
      <Framed art="station2" position={[2.35, 8.1, HANG]} height={2.1} frame="#d9a21d" />
        </>
      )}
      <Framed art="station3" position={[6.15, 7.9, HANG]} height={2.7} frame="wood" />

      {/* Between the station and the lockers: manga, the Totoro lamp and a reading lamp over a big leafy plant */}
      <TubeShelf position={[7.65, -0.75]} width={4.1} height={6.65} levels={[0.62, 2.78, 5.5]}>
        <Library books={[...MANGA, { id: "jojo4-1", at: [-1.3, 2.78, -0.28], pose: "front", back: 0.12 }]} />
        <TotoroLamp position={[0.2, 2.78, -0.05]} turn={-0.12} />
        <Potted pot={{ kind: "painted", color: "#efe3c8", second: "#c8391f", pattern: "suns" }} r={0.36} grow={{ model: "haworthia", size: 0.75 }} position={[1.62, 2.78, -0.3]} />
        <MushroomLamp position={[1.15, 5.5, 0]} scale={0.86} />
        <Potted pot={{ kind: "round", color: "#b9721b" }} r={0.5} grow={{ vine: 2.3, seed: 33, count: 13 }} position={[-1.2, 5.5, 0]} />
      </TubeShelf>
      <Cord points={[[8.9, 4.8, WALL_Z + 0.4], [9.4, 4.7, WALL_Z + 0.12], [9.85, 3.6, WALL_Z + 0.06], [9.85, -2, WALL_Z + 0.06], [9.7, -4.4, WALL_Z + 0.3], plugAt(9.5, -4.6)]} color="#e9ac12" />
      <Cord points={[[7.85, 2.06, WALL_Z + 0.35], [8.7, 2.05, WALL_Z + 0.12], [9.4, 1.6, WALL_Z + 0.06], [9.62, -1.5, WALL_Z + 0.06], [9.6, -4.2, WALL_Z + 0.2], plugAt(9.5, -4.6, true)]} color="#4a3524" />
      <Outlet x={9.5} y={-4.6} plugs={["#e9ac12", "#4a3524"]} />
      <Potted pot={{ kind: "stand", color: "#e9e4d8" }} r={1.02} grow={{ model: "birdleaf", size: 0.92, turn: 0.3 }} position={[7.5, FLOOR_Y, -0.35]} />

      <Potted pot={{ kind: "ribbed", color: "#7a1f2b", second: "#7a1f2b" }} r={1.2} grow={{ model: "moneytree", size: 0.5, turn: 0.8 }} position={[-7.9, FLOOR_Y, 0.1]} />

      {/* On and over the lockers */}
      <Rei position={[LOCKERS_X + 4.6, LOCKERS_TOP - 0.03, -1]} height={2.6} turn={-0.1} tilt={0.05} />
      <Potted pot={{ kind: "rings", color: "#e2571f" }} r={0.72} grow={{ vine: 2.6, seed: 14, count: 15, leaf: 0.5 }} position={[LOCKERS_END - 1.1, LOCKERS_TOP, -0.5]} />

      {/* A tree under the big arc lamp */}
      <Framed art="lockers" position={[LOCKERS_END + 2.15, 4.7, HANG]} height={2.35} />
      <Potted pot={{ kind: "round", color: "#c07a18" }} r={1.12} grow={{ model: "moneysmall", size: 0.56, turn: 2.2 }} position={[LOCKERS_END + 2.1, FLOOR_Y, 0.2]} />
      <ArcLamp position={[LOCKERS_END + 4.7, FLOOR_Y, -1.1]} />
      <Cord points={[[LOCKERS_END + 4.7, FLOOR_Y + 0.05, -1.95], [LOCKERS_END + 4.3, FLOOR_Y + 0.04, -2.1], [LOCKERS_END + 3.9, -5.6, WALL_Z + 0.2], plugAt(LOCKERS_END + 3.8, -4.6)]} />
      <Outlet x={LOCKERS_END + 3.8} y={-4.6} plugs={["#15130f", null]} />

      {/* In front of the corkboard */}
      <TrackLight from={[BOARD.x - 3.6, TRACK.y, TRACK.z]} to={[BOARD.x + 3.6, TRACK.y, TRACK.z]} heads={TRACK_HEADS} />
    </>
  );
}

export default memo(Room);
