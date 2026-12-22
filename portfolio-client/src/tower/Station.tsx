import { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import { dialTexture } from "./art";
import { kit } from "./kit";
import { FLOOR_Y } from "./layout";
import { mergeRods } from "./merge";
import Part from "./Part";
import Plant from "./Plants";
import { Book } from "./Props";
import Row from "./Books";
import { StarOrb, StrawHat, WallShelf } from "./Decor";
import { BubbleLamp, MushroomLamp } from "./Lamps";

const HALF_W = 4.55;
const BACK = -2.2;
const FRONT = 1.3;
const MIDDLE_Y = -2.75;
const LOWER_Y = -5.3;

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

const CONE = [[0.3, -0.1], [0.62, 0], [0.86, 0.09], [0.9, 0.13], [0.96, 0.15], [1.04, 0.12], [1.1, 0.05]].map(([x, y]) => new THREE.Vector2(x, y));

function Speaker({ x }: { x: number }) {
  return (
    <group position={[x, MIDDLE_Y + 0.04, -0.2]} rotation-y={x < 0 ? 0.12 : -0.12}>
      <Part size={[1.3, 2, 1.25]} bevel={0.03} position={[0, 1, 0]} material={kit.vinyl} />
      <Part size={[1.2, 1.9, 0.03]} bevel={0.012} position={[0, 1, 0.63]} material={kit.playerWood} />
      {([[0.72, 0.42], [1.5, 0.18]] as const).map(([y, r]) => (
        <group key={y} position={[0, y, 0.645]} rotation-x={Math.PI / 2} scale={r}>
          {/* Cone inside a rubber surround, then the trim ring */}
          <mesh material={kit.cone}>
            <latheGeometry args={[CONE, 64]} />
          </mesh>
          <mesh rotation-x={Math.PI / 2} material={kit.nickel}>
            <torusGeometry args={[1.13, 0.035, 12, 72]} />
          </mesh>
          <mesh position-y={-0.08} scale={[1, 0.5, 1]} material={kit.blackPlastic}>
            <sphereGeometry args={[0.33, 32, 16]} />
          </mesh>
          {[0.4, 1.97, 3.54, 5.11].map((a) => (
            <mesh key={a} position={[Math.cos(a) * 1.26, 0.03, Math.sin(a) * 1.26]} material={kit.nickel}>
              <cylinderGeometry args={[0.05, 0.05, 0.05, 6]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Tape deck on an amplifier, dials lit. */
function Decks() {
  const dial = useMemo(dialTexture, []);
  useEffect(() => () => dial.dispose(), [dial]);
  return (
    <group position={[-0.55, MIDDLE_Y + 0.04, -0.2]}>
      {[0, 0.72].map((y, i) => (
        <group key={y} position-y={y}>
          <Part size={[3, 0.64, 1.7]} bevel={0.02} position={[0, 0.38, 0]} material={kit.vinyl} />
          <Part size={[2.94, 0.6, 0.04]} bevel={0.012} position={[0, 0.38, 0.86]} material={i ? kit.faceplate : kit.casingDark} />
          <mesh position={[i ? 0.5 : -0.45, 0.42, 0.885]}>
            <planeGeometry args={[i ? 1 : 1.5, 0.3]} />
            <meshStandardMaterial color="#1b0d04" emissive="#ffffff" emissiveMap={dial} emissiveIntensity={i ? 0.8 : 1.3} roughness={0.3} />
          </mesh>
          {i === 1 && <Part size={[0.95, 0.38, 0.03]} bevel={0.01} position={[-0.75, 0.4, 0.885]} material={kit.blackPlastic} />}
          {(i ? [1.2] : [0.62, 0.95, 1.25]).map((x) => (
            <mesh key={x} position={[x, 0.4, 0.93]} rotation-x={Math.PI / 2} material={i ? kit.blackPlastic : kit.nickel} castShadow>
              <cylinderGeometry args={[0.115, 0.125, 0.12, 36]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

const READING = [
  { title: "THE BURNING GOD", colors: ["#b5341f", "#f7e2b0"], size: [1.55, 0.3, 1.1], turn: 0.1 },
  { title: "THE DRAGON REPUBLIC", colors: ["#1f5c6b", "#f1e6cc"], size: [1.6, 0.31, 1.12], turn: -0.06 },
  { title: "THE POPPY WAR", colors: ["#ece3d0", "#a8231a"], size: [1.55, 0.28, 1.1], turn: 0.14 },
] as const;

function Station({ stacked }: { stacked: boolean }) {
  const pile = READING.map((book, i) => ({
    ...book,
    y: READING.slice(0, i).reduce((sum, { size }) => sum + size[1], 0) + book.size[1] / 2,
  }));
  return (
    <>
      <Rack />
      <BubbleLamp position={[-0.2, 0, -1.2]} shadows={!stacked} />
      {pile.map(({ y, turn, ...book }) => (
        <group key={book.title} position={[-3.72, y, 0.35]} rotation-y={turn}>
          <Book {...book} />
        </group>
      ))}
      <Plant kind="snake" seed={4} size={1.35} count={13} pot={[0.34, 0.5, "#d9d2c3"]} position={[-3.72, 0.89, 0.25]} />
      <Plant kind="monstera" seed={3} size={1.7} count={11} pot={[0.5, 0.72, "#b5583a"]} position={[3.85, 0, -0.8]} />
      <WallShelf x={3.15} y={3.45} width={3.7}>
        <MushroomLamp position={[-1.1, 0, 0]} />
        <Row from={-0.35} to={0.45} y={0} z={-0.05} height={0.95} depth={0.75} thickness={0.14} seed={61} />
        <Plant kind="pothos" seed={27} size={1.15} count={13} drop={1.9} pot={[0.4, 0.55, "#c98d5e"]} position={[1.25, 0, 0.05]} />
      </WallShelf>
      <StarOrb position={[3.1, 0, 0.75]} />
      <StrawHat position={[1, LOWER_Y + 1.3, -0.3]} />
      <Speaker x={-3.45} />
      <Speaker x={3.45} />
      <Decks />
      <Row from={1.25} to={2.5} y={MIDDLE_Y + 0.04} z={-0.2} height={1.55} depth={1.1} thickness={0.17} seed={8} />
      <Row kind="records" from={-4.2} to={-0.6} y={LOWER_Y + 0.04} z={-0.4} height={2} depth={2} thickness={0.055} seed={12} />
      <Part size={[1.9, 1.25, 1.9]} bevel={0.03} position={[1, LOWER_Y + 0.66, -0.3]} material={kit.playerWood} />
      <Plant kind="pothos" seed={9} size={1.3} count={11} drop={1.4} pot={[0.5, 0.75, "#e3ddcf"]} position={[3.2, LOWER_Y + 0.04, 0.2]} />
    </>
  );
}

export default memo(Station);
