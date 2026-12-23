import { useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { kit } from "./kit";
import { WALL_Z } from "./layout";
import { mergeBoxes, mergeRods } from "./merge";
import Part from "./Part";

type Position = [number, number, number];

/** Narrow walnut ledge for showing covers. Children stand on it: y = 0 is the top, z = 0 the wall. */
export function Ledge({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  return (
    <group position={[x, y, WALL_Z]}>
      <Part size={[width, 0.14, 0.95]} bevel={0.02} position={[0, -0.07, 0.475]} material={kit.shelfWood} />
      <Part size={[width, 0.3, 0.09]} bevel={0.02} position={[0, 0.02, 0.92]} material={kit.shelfWood} />
      {children}
    </group>
  );
}

const TUBE_DEPTH = 1.75;

/** Boards between two bent green tubes. `levels` are the heights of the boards from the bottom of the tubes. */
export function TubeShelf({ position, width, height, levels, children }: { position: [number, number]; width: number; height: number; levels: number[]; children: ReactNode }) {
  const key = levels.join();
  const frame = useMemo(() => {
    const r = TUBE_DEPTH / 2 - 0.08;
    const loop = new THREE.CurvePath<THREE.Vector3>();
    const arc = (cy: number, from: number) =>
      new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new THREE.Vector3(0, cy + Math.sin(from + (i / 12) * Math.PI) * r, Math.cos(from + (i / 12) * Math.PI) * r)));
    loop.add(new THREE.LineCurve3(new THREE.Vector3(0, r, r), new THREE.Vector3(0, height - r, r)));
    loop.add(arc(height - r, 0));
    loop.add(new THREE.LineCurve3(new THREE.Vector3(0, height - r, -r), new THREE.Vector3(0, r, -r)));
    loop.add(arc(r, Math.PI));
    const tube = new THREE.TubeGeometry(loop, 160, 0.075, 14, true);
    const boards = key.split(",").map(Number).flatMap((y) => [
      { size: [width - 0.1, 0.1, TUBE_DEPTH - 0.2] as Position, at: [0, y - 0.05, 0] as Position, bevel: 0.03 },
      { size: [width - 0.1, 0.24, 0.05] as Position, at: [0, y + 0.02, -TUBE_DEPTH / 2 + 0.12] as Position, bevel: 0.015 },
    ]);
    const sides = [-1, 1].map((side) => tube.clone().translate((side * width) / 2, 0, 0));
    tube.dispose();
    return mergeGeometries([...sides, mergeBoxes(boards)].map((g) => (g.index ? g.toNonIndexed() : g)));
  }, [width, height, key]);
  useEffect(() => () => frame.dispose(), [frame]);
  return (
    <group position={[position[0], position[1], WALL_Z + TUBE_DEPTH / 2]}>
      <mesh geometry={frame} castShadow receiveShadow>
        <meshPhysicalMaterial color="#17754a" roughness={0.38} clearcoat={0.5} clearcoatRoughness={0.2} />
      </mesh>
      {children}
    </group>
  );
}

export const LADDER_DEPTH = 1.9;

/** Black wire ladders on the wall with walnut boards hooked between them. */
export function LadderShelves({
  ladders,
  bottom,
  top,
  boards,
  children,
}: {
  /** x of each ladder. */
  ladders: number[];
  bottom: number;
  top: number;
  boards: { from: number; to: number; y: number }[];
  children: ReactNode;
}) {
  const key = JSON.stringify([ladders, bottom, top, boards]);
  const { wire, wood } = useMemo(() => {
    const [xs, low, high, shelves] = JSON.parse(key) as [number[], number, number, typeof boards];
    const rods: Parameters<typeof mergeRods>[0] = [];
    for (const x of xs) {
      for (const z of [0.05, LADDER_DEPTH]) rods.push({ from: [x, low, z], to: [x, high, z], r: 0.036 });
      const rungs = Math.round((high - low) / 0.72);
      for (let i = 0; i <= rungs; i++) {
        const y = low + (i / rungs) * (high - low);
        rods.push({ from: [x, y, 0.05], to: [x, y, LADDER_DEPTH], r: 0.03 });
      }
    }
    return {
      wire: mergeRods(rods, 10),
      wood: mergeBoxes(shelves.map(({ from, to, y }) => ({ size: [to - from - 0.05, 0.17, LADDER_DEPTH - 0.08], at: [(from + to) / 2, y - 0.085, LADDER_DEPTH / 2], bevel: 0.025 }))),
    };
  }, [key]);
  useEffect(
    () => () => {
      wire.dispose();
      wood.dispose();
    },
    [wire, wood],
  );
  return (
    <group position-z={WALL_Z}>
      <mesh geometry={wire} material={kit.blackSteel} castShadow receiveShadow />
      <mesh geometry={wood} material={kit.shelfWood} castShadow receiveShadow />
      {children}
    </group>
  );
}
