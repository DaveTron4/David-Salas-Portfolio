import { memo, useEffect, useMemo } from "react";
import Row, { Library } from "./Books";
import { Cord, Outlet } from "./Cords";
import { StarOrb, StrawHat } from "./Decor";
import { kit } from "./kit";
import { BubbleLamp } from "./Lamps";
import { FLOOR_Y, plugAt } from "./layout";
import { lineUp, type Placed } from "./library";
import { mergeRods } from "./merge";
import Part from "./Part";
import Potted from "./Plants";
import Scope from "./Scope";
import { Ledge } from "./Shelves";
import Speaker from "./Speaker";

const HALF_W = 4.55;
const BACK = -2.2;
const FRONT = 1.3;
const MIDDLE_Y = -2.95;
const LOWER_Y = -6.4;

/** Chrome wire rack with a walnut board on top. */
function Rack() {
  const { wires, posts } = useMemo(() => {
    const rods: Parameters<typeof mergeRods>[0] = [];
    for (const y of [-0.32, MIDDLE_Y, LOWER_Y]) {
      for (const z of [BACK, FRONT])
        for (const dy of [0, -0.17]) rods.push({ from: [-HALF_W, y + dy, z], to: [HALF_W, y + dy, z], r: 0.028 });
      for (const x of [-HALF_W, HALF_W])
        for (const dy of [0, -0.17]) rods.push({ from: [x, y + dy, BACK], to: [x, y + dy, FRONT], r: 0.028 });
      for (const z of [-1.1, 0.2]) rods.push({ from: [-HALF_W, y - 0.02, z], to: [HALF_W, y - 0.02, z], r: 0.022 });
      for (let x = -HALF_W + 0.16; x < HALF_W; x += 0.16) rods.push({ from: [x, y + 0.012, BACK], to: [x, y + 0.012, FRONT], r: 0.012 });
      // Zigzag truss along the front edge
      for (let i = 0; i < 26; i++) {
        const x = -HALF_W + (i * HALF_W * 2) / 26;
        const next = x + (HALF_W * 2) / 26;
        rods.push({ from: [x, y - (i % 2 ? 0.17 : 0), FRONT], to: [next, y - (i % 2 ? 0 : 0.17), FRONT], r: 0.011 });
      }
    }
    const corners = [-HALF_W, HALF_W].flatMap((x) => [BACK, FRONT].map((z) => [x, z] as const));
    const uprights = corners.flatMap(([x, z]) => [
      { from: [x, FLOOR_Y, z] as [number, number, number], to: [x, -0.2, z] as [number, number, number], r: 0.085 },
      ...[-0.4, MIDDLE_Y - 0.08, LOWER_Y - 0.08].map((y) => ({
        from: [x, y - 0.16, z] as [number, number, number],
        to: [x, y + 0.16, z] as [number, number, number],
        r: 0.125,
      })),
    ]);
    return { wires: mergeRods(rods, 6), posts: mergeRods(uprights, 24) };
  }, []);
  useEffect(
    () => () => {
      wires.dispose();
      posts.dispose();
    },
    [wires, posts],
  );
  return (
    <>
      <mesh geometry={wires} material={kit.silver} castShadow receiveShadow />
      <mesh geometry={posts} material={kit.silver} castShadow receiveShadow />
      <Part size={[HALF_W * 2 + 0.35, 0.22, 3.85]} bevel={0.03} position={[0, -0.11, -0.45]} material={kit.shelfWood} />
    </>
  );
}

const TRILOGY = ["poppy-war", "dragon-republic", "burning-god"].map((id, i): Placed => ({ id, at: [(i - 1) * 1.68, 0, 0.42], pose: "front", back: 0.09, turn: 0 }));
const READING: Placed[] = [
  { id: "babel", at: [-3.72, 0, -0.55], pose: "flat", turn: 0.05 },
  { id: "yellowface", at: [-3.7, 0.42, -0.55], pose: "flat", turn: -0.08 },
];
const MANUALS = lineUp(["pragmatic", "clean-code", "design-things", "grokking"], 1.35, MIDDLE_Y + 0.04, -0.2);
/** Outlet beside the rack. */
const OUTLET = [5.45, -4.6] as const;

function Station({ stacked, playing }: { stacked: boolean; playing: boolean }) {
  return (
    <>
      <Rack />
      <BubbleLamp position={[-0.2, 0, -1.2]} scale={1.2} shadows={!stacked} />
      <Cord points={[[-0.2, 0.05, -1.85], [-0.15, 0.05, -2.2], [-0.1, -0.5, -2.34], [0.9, -1.9, -2.33], [3.2, -2.5, -2.3], [4.9, -3.4, -2.2], plugAt(...OUTLET)]} />
      <Outlet x={OUTLET[0]} y={OUTLET[1]} plugs={["#15130f", "#15130f"]} />
      <Cord points={[[2.2, MIDDLE_Y + 0.08, -2], [3.4, MIDDLE_Y - 0.6, -2.3], [4.8, -4.6, -2.2], plugAt(...OUTLET, true)]} />

      <Library books={[...READING, ...MANUALS]} />
      <Potted pot={{ kind: "block", color: "#d8511f" }} r={0.42} grow={{ model: "haworthia", size: 0.95 }} position={[-3.72, 0.84, -0.45]} rotation-y={0.4} />
      <Potted pot={{ kind: "ribbed", color: "#1f4f3a", second: "#1f4f3a" }} r={0.66} grow={{ model: "calathea", size: 0.62, turn: 0.6 }} position={[3.8, 0, -0.95]} />
      <StarOrb position={[3.35, 0, 0.8]} />

      {/* The trilogy, covers out */}
      <Ledge x={-3.55} y={2.85} width={5.3}>
        <Library books={TRILOGY} />
      </Ledge>

      <Speaker position={[-3.45, MIDDLE_Y + 0.04, -0.2]} turn={0.12} />
      <Speaker position={[3.6, MIDDLE_Y + 0.04, -0.2]} turn={-0.12} />
      <Scope position={[-0.72, MIDDLE_Y + 0.04, -0.25]} playing={playing} />

      <Row kind="records" from={-4.2} to={-0.4} y={LOWER_Y + 0.04} z={-0.45} height={3.1} depth={3.1} thickness={0.06} seed={12} />
      <Part size={[2.1, 1.35, 2.2]} bevel={0.03} position={[1.15, LOWER_Y + 0.72, -0.35]} material={kit.playerWood} />
      <StrawHat position={[1.15, LOWER_Y + 1.4, -0.3]} />
      <Potted pot={{ kind: "drip", color: "#e4d6ba" }} r={0.55} grow={{ vine: 0.9, seed: 9, count: 11 }} position={[3.25, LOWER_Y + 0.04, 0.1]} />
    </>
  );
}

export default memo(Station);
