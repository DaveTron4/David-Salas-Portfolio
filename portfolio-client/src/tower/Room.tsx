import { memo, useEffect, useMemo, type RefObject } from "react";
import * as THREE from "three";
import { kit } from "./kit";
import { BOARD, CEILING_LAMPS, DESK_X, FLOOR_D, FLOOR_Y, LOCKERS_X, ROOM_W, ROOM_X, shadowIn, TRACK, WALL_H, WALL_Z, type Zone } from "./layout";
import { mergeRods } from "./merge";
import Row from "./Books";
import { Candle, Vase, WallShelf } from "./Decor";
import { ArcLamp, Pendant, TiffanyLamp, TrackLight } from "./Lamps";
import Part from "./Part";
import Plant from "./Plants";
import { posterTexture, type Print } from "./posters";
import TravelingLights from "./TravelingLights";

/** Overhead spotlight on a dimmer, aimed at one part of the room. */
function Downlight({
  zone,
  from,
  to,
  angle,
  intensity,
  detail,
}: {
  zone: Zone;
  from: [number, number, number];
  to: [number, number, number];
  angle: number;
  intensity: number;
  detail: number;
}) {
  const target = useMemo(() => new THREE.Object3D(), []);
  const ref = useMemo(() => shadowIn(zone), [zone]);
  return (
    <>
      <primitive object={target} position={to} />
      <spotLight
        ref={ref}
        target={target}
        color="#ffc592"
        position={from}
        angle={angle}
        penumbra={1}
        intensity={intensity}
        decay={1.6}
        castShadow
        shadow-mapSize={[detail, detail]}
        shadow-camera-near={0.4}
        shadow-radius={8}
        shadow-normalBias={0.03}
        shadow-bias={-0.0004}
      />
    </>
  );
}

function Poster({ print, position: [x, y], height, frame = "black" }: { print: Print; position: [number, number]; height: number; frame?: "black" | "wood" }) {
  const texture = useMemo(() => posterTexture(print), [print]);
  useEffect(() => () => texture.dispose(), [texture]);
  const width = height * 0.75;
  return (
    <group position={[x, y, WALL_Z + 0.05]}>
      <Part size={[width + 0.16, height + 0.16, 0.1]} bevel={0.012} material={frame === "wood" ? kit.playerWood : kit.blackPlastic} />
      <mesh position-z={0.052} receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshPhysicalMaterial map={texture} roughness={0.8} clearcoat={0.35} clearcoatRoughness={0.15} />
      </mesh>
    </group>
  );
}

/** Pot in a rope hanger, tied to the pipe. */
function Hanging({ x, y, seed }: { x: number; y: number; seed: number }) {
  const ropes = useMemo(() => {
    const top = PIPE_Y - y;
    return mergeRods(
      [0, 1, 2].map((i) => {
        const a = (i * Math.PI * 2) / 3 + 0.5;
        return { from: [Math.sin(a) * 0.5, 0.6, Math.cos(a) * 0.5], to: [0, top, 0], r: 0.014 };
      }),
    );
  }, [y]);
  useEffect(() => () => ropes.dispose(), [ropes]);
  return (
    <Plant kind="pothos" seed={seed} size={1.35} count={15} drop={2} pot={[0.5, 0.65, "#c98d5e"]} position={[x, y, WALL_Z + 0.75]}>
      <mesh geometry={ropes} castShadow>
        <meshStandardMaterial color="#cdb48c" roughness={1} />
      </mesh>
    </Plant>
  );
}

const OVER_LOCKERS = [2.9, 7.5].map((x) => new THREE.Vector3(LOCKERS_X + x, 8.55, 2.4));
const TRACK_HEADS = [-2.2, 0, 2.2].map((x): { x: number; aim: [number, number, number] } => ({ x: BOARD.x + x, aim: [BOARD.x + x * 0.8, 3.5, -1.5] }));
const PIPE_Y = 5.75;
const PIPE_Z = WALL_Z + 0.75;

function Room({ stacked, progress }: { stacked: boolean; progress: RefObject<number> }) {
  // Phones get lighter shadows
  const detail = stacked ? 1024 : 2048;
  const brackets = [-10.4, -5.6, -0.8, 4];
  return (
    <>
      {/* Just enough to keep the corners from going black. The lamps do the rest. */}
      <hemisphereLight args={["#ffcf9e", "#4a2d1a", 0.2]} />
      <TravelingLights progress={progress} stacked={stacked} detail={detail} />
      <Downlight key={`station${detail}`} zone="station" from={[-1.2, 8.6, 8]} to={[0.1, 0.8, -0.4]} angle={0.5} intensity={75} detail={detail} />
      <Downlight key={`lockers${detail}`} zone="lockers" from={[LOCKERS_X + 3.4, 10.5, 12.5]} to={[LOCKERS_X + 5, 0.2, 0]} angle={0.62} intensity={215} detail={detail} />
      <mesh position={[ROOM_X, FLOOR_Y + WALL_H / 2, WALL_Z]} material={kit.concrete} receiveShadow>
        <planeGeometry args={[ROOM_W, WALL_H]} />
      </mesh>
      <mesh position={[ROOM_X, FLOOR_Y, WALL_Z + FLOOR_D / 2]} rotation-x={-Math.PI / 2} material={kit.floor} receiveShadow>
        <planeGeometry args={[ROOM_W, FLOOR_D]} />
      </mesh>
      <Part size={[ROOM_W, 0.55, 0.12]} bevel={0.02} position={[ROOM_X, FLOOR_Y + 0.27, WALL_Z + 0.06]} material={kit.blackSteel} />

      {CEILING_LAMPS[stacked ? "stacked" : "wide"].map((position, i) => (
        // The first one's light is in TravelingLights
        <Pendant key={position.x} position={position} light={i ? 5 : 0} />
      ))}
      {OVER_LOCKERS.map((position) => (
        <Pendant key={position.x} position={position} />
      ))}

      {/* Pipe under the name; plants hang from it */}
      <mesh position={[-4, PIPE_Y, PIPE_Z]} rotation-z={Math.PI / 2} material={kit.blackSteel} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 18, 24]} />
      </mesh>
      {brackets.map((x) => (
        <mesh key={x} position={[x, PIPE_Y, (WALL_Z + PIPE_Z) / 2]} rotation-x={Math.PI / 2} material={kit.blackSteel} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.75, 16]} />
        </mesh>
      ))}
      <Hanging x={-4.55} y={3.7} seed={21} />

      <Poster print="poppy" position={[-2.45, 3.7]} height={2.5} />
      <Poster print="arches" position={[-0.1, 4.3]} height={1.7} frame="wood" />
      <Poster print="hills" position={[-7.6, 3.4]} height={3} frame="wood" />
      <Poster print="night" position={[7.1, 6.75]} height={2.5} />
      <Poster print="leaves" position={[LOCKERS_X + 12.9, 6]} height={2.8} frame="wood" />

      {/* Shelves between the station and the lockers */}
      <WallShelf x={7.1} y={3.35} width={3.3}>
        <Plant kind="pothos" seed={33} size={1.25} count={13} drop={1.7} pot={[0.42, 0.6, "#e3ddcf"]} position={[-1.05, 0, 0.05]} />
        <Row from={-0.45} to={0.5} y={0} z={-0.05} height={1.05} depth={0.8} thickness={0.16} seed={64} />
        <Vase position={[1.1, 0, 0]} color="#3f7f86" />
      </WallShelf>
      <WallShelf x={7.1} y={0.35} width={3.3}>
        <TiffanyLamp position={[0.45, 0, 0]} />
        <Candle position={[-0.85, 0, 0.25]} />
        <Plant kind="snake" seed={15} size={1} count={10} pot={[0.26, 0.38, "#b5583a"]} position={[-1.3, 0, -0.1]} />
      </WallShelf>

      <Plant kind="palm" seed={5} size={5.3} count={13} pot={[0.9, 1.5, "#8d8a83"]} position={[6.8, FLOOR_Y, 0.1]} />
      <Plant kind="snake" seed={6} size={3.4} count={16} pot={[0.75, 1.3, "#b5583a"]} position={[-6.4, FLOOR_Y, -0.3]} />
      <Plant kind="monstera" seed={11} size={3.3} count={15} pot={[0.9, 1.5, "#d9d2c3"]} position={[LOCKERS_X + 13.1, FLOOR_Y, -0.2]} />
      <ArcLamp position={[LOCKERS_X + 14.7, FLOOR_Y, -1.1]} />

      {/* Around the desk */}
      <TrackLight from={[BOARD.x - 3.4, TRACK.y, TRACK.z]} to={[BOARD.x + 3.4, TRACK.y, TRACK.z]} heads={TRACK_HEADS} />
      <WallShelf x={DESK_X + 5.6} y={3.6} width={3}>
        <Plant kind="pothos" seed={45} size={1.2} count={13} drop={2} pot={[0.42, 0.6, "#b5583a"]} position={[-0.85, 0, 0.05]} />
        <Row from={-0.2} to={1.1} y={0} z={-0.05} height={1} depth={0.8} thickness={0.15} seed={71} />
      </WallShelf>
    </>
  );
}

export default memo(Room);
