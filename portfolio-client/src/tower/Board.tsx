import { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import Row, { Library } from "./Books";
import { corkTexture, pinned, pinnedTexture, type Pinned } from "./boardArt";
import { kit } from "./kit";
import { Cord, Outlet } from "./Cords";
import Framed from "./Framed";
import { DonutLamp, TiffanyLamp, WallLamp } from "./Lamps";
import { BOARD, FLOOR_Y, plugAt, TIFFANY, WALL_LAMP, WALL_Z } from "./layout";
import { mergeBoxes, mergeRods } from "./merge";
import { Thing } from "./Objects";
import Part from "./Part";
import Potted from "./Plants";

const RAIL = 0.17;
/** Outlet left of the sideboard. */
const SOCKET = [BOARD.x - 5.1, -4.6] as const;

function Pin({ color, ...props }: { color: string; position: [number, number, number] }) {
  return (
    <group {...props} rotation={[1.5, 0, 0.1]}>
      <mesh position-y={0.09} castShadow>
        <cylinderGeometry args={[0.035, 0.05, 0.13, 20]} />
        <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.6} />
      </mesh>
      <mesh position-y={0.17} castShadow>
        <cylinderGeometry args={[0.068, 0.06, 0.035, 24]} />
        <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.6} />
      </mesh>
    </group>
  );
}

function Sheet({ item, layer }: { item: Pinned; layer: number }) {
  const texture = useMemo(() => pinnedTexture(item), [item]);
  useEffect(() => () => texture.dispose(), [texture]);
  const { at, size, turn, pinColor, pin = [0, size[1] / 2 - 0.07] } = item;
  return (
    <group position={[at[0], at[1], 0.03 + layer * 0.006]} rotation-z={turn}>
      {/* Held at the top, so the bottom stands off the cork a little */}
      <group position-z={size[1] * 0.0125} rotation-x={-0.025}>
        <mesh castShadow receiveShadow>
          <planeGeometry args={size} />
          <meshStandardMaterial map={texture} alphaTest={0.5} roughness={0.75} side={THREE.DoubleSide} />
        </mesh>
        {item.id === "portrait" && (
          <mesh position={[0, 0.13, 0.004]} receiveShadow>
            <planeGeometry args={[1.66, 1.66]} />
            <meshPhysicalMaterial map={kit.portrait} roughness={0.5} clearcoat={0.4} clearcoatRoughness={0.2} />
          </mesh>
        )}
      </group>
      <Pin position={[pin[0], pin[1], 0]} color={pinColor} />
    </group>
  );
}

const STRAND = ["#d9502f", "#f1ead9", "#2a7f86", "#e8b21e", "#f1ead9", "#7a3b8f", "#d9502f", "#e8b21e", "#2a7f86", "#f1ead9", "#d9502f"];
/** Pins with keychains and charms on them, and two free ones for more. */
const HOOKS: { x: number; y: number; color: string; charm?: "beads" | "disc" | "key" }[] = [
  { x: 1.95, y: -0.98, color: "#1f8a70", charm: "beads" },
  { x: 2.5, y: -1.12, color: "#e8b21e", charm: "disc" },
  { x: 3.05, y: -0.98, color: "#c4261d" },
  { x: 3.55, y: -0.86, color: "#d8d5cc", charm: "key" },
  { x: 4.02, y: -1.05, color: "#ee7b30" },
];

function Charm({ kind }: { kind: "beads" | "disc" | "key" }) {
  const metal = useMemo(
    () => mergeRods(kind === "beads" ? [{ from: [0, 0, 0], to: [0, -1.28, 0], r: 0.008 }] : [{ from: [0, -0.12, 0], to: [0, -0.32, 0], r: 0.012 }, ...(kind === "key" ? [{ from: [0, -0.55, 0] as [number, number, number], to: [0, -0.95, 0] as [number, number, number], r: 0.028 }, { from: [0, -0.9, 0] as [number, number, number], to: [0.1, -0.9, 0] as [number, number, number], r: 0.025 }, { from: [0, -0.8, 0] as [number, number, number], to: [0.08, -0.8, 0] as [number, number, number], r: 0.025 }] : [])]),
    [kind],
  );
  useEffect(() => () => metal.dispose(), [metal]);
  return (
    <group position-z={0.12}>
      <mesh geometry={metal} material={kit.nickel} castShadow />
      {kind === "beads" ? (
        <>
          {STRAND.map((color, i) => (
            <mesh key={i} position-y={-0.1 - i * 0.105} castShadow>
              <sphereGeometry args={[i % 3 === 2 ? 0.062 : 0.05, 18, 14]} />
              <meshPhysicalMaterial color={color} roughness={0.2} clearcoat={0.8} />
            </mesh>
          ))}
          <mesh position-y={-1.36} rotation-z={Math.PI / 4} castShadow>
            <octahedronGeometry args={[0.15]} />
            <meshPhysicalMaterial color="#ee7b30" roughness={0.1} clearcoat={1} />
          </mesh>
        </>
      ) : (
        <mesh position-y={-0.08} material={kit.nickel} castShadow>
          <torusGeometry args={[0.09, 0.014, 10, 32]} />
        </mesh>
      )}
      {kind === "disc" && (
        <mesh position-y={-0.6} castShadow>
          <ringGeometry args={[0.06, 0.29, 48]} />
          <meshPhysicalMaterial color="#1f9a93" roughness={0.2} clearcoat={0.8} />
        </mesh>
      )}
      {kind === "key" && (
        <mesh position-y={-0.44} material={kit.brass} castShadow>
          <torusGeometry args={[0.11, 0.035, 12, 32]} />
        </mesh>
      )}
    </group>
  );
}

/** Walnut sideboard with records in the middle. Its top is at y = 0. */
function Sideboard() {
  const [w, h, back, front] = [8.6, 4.4, -2.3, 0.7];
  const [d, z] = [front - back, (front + back) / 2];
  const { doors, legs } = useMemo(
    () => ({
      doors: mergeBoxes([-1, 1].map((side) => ({ size: [2.55, h - 0.5, 0.1] as [number, number, number], at: [side * 2.82, -h / 2, front - 0.02] as [number, number, number], bevel: 0.02 }))),
      legs: mergeBoxes([-1, 1].flatMap((x) => [-1, 1].map((k) => ({ size: [0.16, 2.7, 0.16] as [number, number, number], at: [x * 3.9, -h - 1.3, z + k * 1.2] as [number, number, number] })))),
    }),
    [h, front, z],
  );
  useEffect(() => () => [doors, legs].forEach((g) => g.dispose()), [doors, legs]);
  return (
    <group position-x={BOARD.x}>
      {[-0.11, -h + 0.11].map((y) => (
        <Part key={y} size={[w, 0.22, d]} bevel={0.03} position={[0, y, z]} material={kit.shelfWood} />
      ))}
      {[-w / 2 + 0.11, -1.5, 1.5, w / 2 - 0.11].map((x) => (
        <Part key={x} size={[0.2, h - 0.3, d - 0.1]} bevel={0.02} position={[x, -h / 2, z]} material={kit.shelfWood} />
      ))}
      <Part size={[w - 0.2, h - 0.2, 0.06]} position={[0, -h / 2, back + 0.05]} material={kit.interior} />
      <mesh geometry={doors} material={kit.playerWood} castShadow receiveShadow />
      <mesh geometry={legs} material={kit.blackSteel} castShadow />
      <Row kind="records" from={-1.35} to={1.35} y={-h + 0.24} z={-0.8} height={3.1} depth={2.6} thickness={0.06} seed={81} />
      <TiffanyLamp position={[TIFFANY.x - BOARD.x, 0, TIFFANY.z]} scale={1.28} />
      <Library books={[{ id: "yellowface", at: [-0.95, 0, -0.7], pose: "flat", turn: 1.5 }, { id: "babel", at: [-0.92, 0.42, -0.7], pose: "flat", turn: 1.62 }]} />
      <Potted pot={{ kind: "bowl", color: "#ece1c6", second: "#ece1c6" }} r={0.5} grow={{ model: "haworthia", size: 1.1 }} position={[-0.95, 0.84, -0.75]} />
      <Thing model="bottlevase" position={[0.95, 0, -1.3]} scale={0.7} />
      <Potted pot={{ kind: "painted", color: "#f0e6cd", second: "#1c1a18", pattern: "checks" }} r={0.62} grow={{ model: "alocasia", size: 0.33, turn: 2 }} position={[3.15, 0, -0.9]} />
    </group>
  );
}

/** Corkboard about David, with a sideboard under it and lamps on either side. */
function Board() {
  const { w, h } = BOARD;
  const cork = useMemo(corkTexture, []);
  const items = useMemo(pinned, []);
  const frame = useMemo(
    () =>
      mergeBoxes([
        ...[-1, 1].map((side) => ({ size: [w + RAIL * 2, RAIL, 0.16] as [number, number, number], at: [0, side * (h / 2 + RAIL / 2), 0] as [number, number, number], bevel: 0.02 })),
        ...[-1, 1].map((side) => ({ size: [RAIL, h, 0.16] as [number, number, number], at: [side * (w / 2 + RAIL / 2), 0, 0] as [number, number, number], bevel: 0.02 })),
      ]),
    [w, h],
  );
  useEffect(
    () => () => {
      cork.dispose();
      frame.dispose();
    },
    [cork, frame],
  );
  return (
    <>
    <Sideboard />
    <DonutLamp position={[BOARD.x - 5.55, 7.4, WALL_Z + 0.36]} />
    <Cord points={[[BOARD.x - 5.65, 6.9, WALL_Z + 0.1], [BOARD.x - 5.6, 3.6, WALL_Z + 0.06], [BOARD.x - 5.3, -3.6, WALL_Z + 0.08], plugAt(...SOCKET)]} color="#d8412a" />
    <Cord points={[[TIFFANY.x - 0.5, 0.05, TIFFANY.z - 0.4], [TIFFANY.x - 1, 0.04, -2.1], [TIFFANY.x - 1.25, -0.5, -2.26], [TIFFANY.x - 1.5, -3.6, WALL_Z + 0.14], plugAt(...SOCKET, true)]} />
    <Outlet x={SOCKET[0]} y={SOCKET[1]} plugs={["#d8412a", "#15130f"]} />

    {/* Orange lamp over a print, between the board and the desk */}
    <WallLamp position={WALL_LAMP.toArray()} reach={WALL_LAMP.z - WALL_Z} />
    <Cord points={[[WALL_LAMP.x, WALL_LAMP.y + 0.42, WALL_Z + 0.08], [WALL_LAMP.x - 0.5, WALL_LAMP.y - 0.5, WALL_Z + 0.06], [WALL_LAMP.x - 1.35, WALL_LAMP.y - 1.9, WALL_Z + 0.05], [WALL_LAMP.x - 1.45, 1, WALL_Z + 0.05], [WALL_LAMP.x - 1.4, -3.6, WALL_Z + 0.08], plugAt(WALL_LAMP.x - 1.35, -4.6)]} color="#e0491c" />
    <Outlet x={WALL_LAMP.x - 1.35} y={-4.6} plugs={["#e0491c", null]} />
    <Framed art="board1" position={[WALL_LAMP.x + 1.1, 4.15, WALL_Z + 0.07]} height={2.05} frame="#1f5f78" />
    <Potted pot={{ kind: "painted", color: "#e5b52a", second: "#26437a", pattern: "waves" }} r={0.98} grow={{ model: "calathea", size: 1.02, turn: 0.4 }} position={[WALL_LAMP.x - 0.2, FLOOR_Y, 0]} />
    <group position={[BOARD.x, BOARD.y, WALL_Z + 0.08]}>
      <mesh geometry={frame} material={kit.shelfWood} castShadow receiveShadow />
      <Part size={[w, h, 0.05]} bevel={0.002} position-z={-0.02} material={kit.blackPlastic} />
      <mesh position-z={0.008} receiveShadow>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={cork} bumpMap={cork} bumpScale={2.5} roughness={0.95} />
      </mesh>
      {items.map((item, i) => (
        <Sheet key={item.id} item={item} layer={i} />
      ))}
      {HOOKS.map(({ x, y, color, charm }) => (
        <group key={x} position={[x, y, 0.02]}>
          <Pin color={color} position={[0, 0, 0]} />
          {charm && <Charm kind={charm} />}
        </group>
      ))}
    </group>
    </>
  );
}

export default memo(Board);
