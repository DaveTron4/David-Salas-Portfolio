import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { glowTexture, leadedGlassTexture } from "./art";
import { kit } from "./kit";
import { shadowIn } from "./layout";
import { mergeRods } from "./merge";

/* The lamps light the room. Each stands on y = 0 unless noted. */

type Position = [number, number, number];

function useLathe(points: readonly (readonly number[])[], segments = 64) {
  const geometry = useMemo(
    () => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments),
    [points, segments],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

/** Blown glass lit from inside. `stops` run from the bottom of the shade to the top. */
function GlowingGlass({ points, color, stops, strength }: { points: readonly (readonly number[])[]; color: string; stops: readonly string[]; strength: number }) {
  const geometry = useLathe(points, 80);
  const glow = useMemo(() => glowTexture(stops), [stops]);
  useEffect(() => () => glow.dispose(), [glow]);
  return (
    <mesh geometry={geometry}>
      <meshPhysicalMaterial
        color={color}
        emissive="#ffffff"
        emissiveMap={glow}
        emissiveIntensity={strength}
        roughness={0.22}
        clearcoat={1}
        clearcoatRoughness={0.06}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/** Points around part of a circle, for lathe profiles. */
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, steps = 14) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as const;
  });

const BUBBLES = [
  [0.3, 1.86],
  ...arc(0.5, 2.18, 0.4, 0.31, -Math.PI / 2, Math.PI / 2 - 0.35),
  ...arc(0.46, 2.77, 0.39, 0.3, -Math.PI / 2 + 0.35, Math.PI / 2),
  [0.25, 3.08],
  [0, 3.09],
] as const;
const BUBBLE_GLOW = ["#ffb347", "#ff8a1f", "#f4600c", "#ff9a2e", "#ff8a1f", "#ea560a", "#c94406"];

const lightRef = shadowIn("station");

/** Two stacked rings of orange glass on a chrome stem. */
export function BubbleLamp({ position, shadows }: { position: Position; shadows: boolean }) {
  return (
    <group position={position}>
      <mesh position-y={0.04} material={kit.nickel} castShadow receiveShadow>
        <cylinderGeometry args={[0.6, 0.62, 0.07, 72]} />
      </mesh>
      <mesh position-y={1} material={kit.nickel}>
        <cylinderGeometry args={[0.055, 0.055, 1.9, 28]} />
      </mesh>
      <GlowingGlass points={BUBBLES} color="#f2640f" stops={BUBBLE_GLOW} strength={1.15} />
      <pointLight
        color="#ff9440"
        position-y={2.3}
        intensity={13}
        distance={11}
        decay={1.7}
        ref={lightRef}
        castShadow={shadows}
        shadow-mapSize={[512, 512]}
        shadow-camera-near={0.9}
        shadow-radius={5}
        shadow-normalBias={0.04}
      />
    </group>
  );
}

const DOME = [...arc(0, 0.92, 0.62, 0.46, 0, Math.PI / 2, 18)] as const;
const DOME_GLOW = ["#ffdf9e", "#9fae5a", "#5b7a3a", "#3c5c2d"];
const MUSHROOM_STEM = [[0.36, 0], [0.36, 0.05], [0.12, 0.1], [0.07, 0.3], [0.07, 0.95], [0, 0.95]] as const;

/** Little green mushroom. */
export function MushroomLamp({ position }: { position: Position }) {
  const stem = useLathe(MUSHROOM_STEM, 40);
  return (
    <group position={position}>
      <mesh geometry={stem} material={kit.brass} castShadow receiveShadow />
      <GlowingGlass points={DOME} color="#46682f" stops={DOME_GLOW} strength={0.5} />
      <mesh position-y={0.96}>
        <sphereGeometry args={[0.17, 24, 16]} />
        <meshBasicMaterial color={[2.6, 1.6, 0.75]} />
      </mesh>
      <pointLight color="#ffc27a" position={[0, 0.72, 0.1]} intensity={3.4} distance={5} decay={1.8} />
    </group>
  );
}

const TIFFANY_SHADE = [...arc(0, 1.35, 1.02, 0.86, 0.02, Math.PI / 2 - 0.1, 22), [0.05, 2.22]] as const;
const TIFFANY_BASE = [
  [0, 0], [0.55, 0], [0.56, 0.06], [0.44, 0.12], [0.3, 0.16], [0.17, 0.27], [0.11, 0.42], [0.15, 0.62], [0.2, 0.76],
  [0.13, 0.9], [0.075, 1.05], [0.06, 1.5], [0.05, 2.18], [0.1, 2.22], [0.1, 2.27], [0.04, 2.33], [0.06, 2.42], [0, 2.5],
] as const;

/** Leaded glass flowers on a bronze foot. */
export function TiffanyLamp({ position }: { position: Position }) {
  const shade = useLathe(TIFFANY_SHADE, 96);
  const foot = useLathe(TIFFANY_BASE, 48);
  const glass = useMemo(leadedGlassTexture, []);
  useEffect(() => () => glass.dispose(), [glass]);
  return (
    <group position={position}>
      <mesh geometry={foot} material={kit.bronze} castShadow receiveShadow />
      <mesh geometry={shade}>
        <meshPhysicalMaterial map={glass} emissive="#ffffff" emissiveMap={glass} emissiveIntensity={1.15} bumpMap={glass} bumpScale={1.5} roughness={0.3} clearcoat={0.6} side={THREE.DoubleSide} />
      </mesh>
      <pointLight color="#ffb566" position-y={1.25} intensity={9} distance={8.5} decay={1.7} />
    </group>
  );
}

const GLOBE = [...arc(0, 0, 0.82, 0.8, -0.95, Math.PI / 2, 26)] as const;
const GLOBE_GLOW = ["#fff0b8", "#ffc93f", "#f7a71a", "#e58d0c", "#c96f08"];

/** Tall arc lamp with an amber globe. The globe hangs to the left of the foot. */
export function ArcLamp({ position }: { position: Position }) {
  const pole = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [[0, 0.3, 0], [0, 4, 0], [0, 7.4, 0.05], [-0.25, 9.6, 0.3], [-1, 11.1, 0.85], [-1.95, 11.2, 1.4], [-2.6, 10.55, 1.75]].map(
          (p) => new THREE.Vector3(...(p as Position)),
        ),
      ),
    [],
  );
  return (
    <group position={position}>
      <mesh position-y={0.16} material={kit.marble} castShadow receiveShadow>
        <cylinderGeometry args={[1, 1, 0.32, 72]} />
      </mesh>
      <mesh material={kit.nickel} castShadow>
        <tubeGeometry args={[pole, 140, 0.055, 16]} />
      </mesh>
      <group position={[-2.68, 9.6, 1.8]} rotation-z={-0.1}>
        <mesh position-y={0.86} material={kit.nickel}>
          <cylinderGeometry args={[0.08, 0.2, 0.22, 32]} />
        </mesh>
        <GlowingGlass points={GLOBE} color="#e8960f" stops={GLOBE_GLOW} strength={1.25} />
        <mesh position-y={-0.1}>
          <sphereGeometry args={[0.24, 24, 20]} />
          <meshBasicMaterial color={[4, 2.6, 1.1]} />
        </mesh>
        <pointLight color="#ffb347" position-y={-0.55} intensity={26} distance={14} decay={1.7} />
      </group>
    </group>
  );
}

const BULB = [...arc(0, -0.09, 0.215, 0.21, -Math.PI / 2, 0.3, 16), [0.18, 0.06], [0.145, 0.15], [0.115, 0.22], [0.1, 0.28]] as const;

/** Cage pendant with a filament bulb on a dimmer. The origin is the middle of the bulb. */
export function Pendant({ position }: { position: THREE.Vector3 }) {
  const bulb = useLathe(BULB, 40);
  const { cage, filament } = useMemo(() => {
    const rods: Parameters<typeof mergeRods>[0] = [];
    // Bail from the socket up to the cord
    for (const side of [-1, 1]) {
      rods.push({ from: [side * 0.13, 0.52, 0], to: [side * 0.34, 0.7, 0], r: 0.016 });
      rods.push({ from: [side * 0.34, 0.7, 0], to: [side * 0.34, 0.86, 0], r: 0.016 });
      rods.push({ from: [side * 0.34, 0.86, 0], to: [0, 1.12, 0], r: 0.016 });
    }
    for (let i = 0; i < 6; i++) {
      const [x, z] = [Math.sin((i * Math.PI) / 3), Math.cos((i * Math.PI) / 3)];
      rods.push({ from: [x * 0.2, 0.36, z * 0.2], to: [x * 0.4, 0.3, z * 0.4], r: 0.014 });
      rods.push({ from: [x * 0.4, 0.3, z * 0.4], to: [x * 0.44, -0.12, z * 0.44], r: 0.014 });
    }
    const loops = new THREE.CatmullRomCurve3(
      Array.from({ length: 13 }, (_, i) => new THREE.Vector3(Math.sin(i * 1.05) * 0.075, i % 2 ? 0.12 : -0.13, Math.cos(i * 1.05) * 0.075)),
    );
    return { cage: mergeRods(rods), filament: new THREE.TubeGeometry(loops, 90, 0.011, 6) };
  }, []);
  useEffect(() => () => [cage, filament].forEach((g) => g.dispose()), [cage, filament]);
  return (
    <group position={position}>
      <mesh position-y={1.12 + 4} material={kit.blackPlastic}>
        <cylinderGeometry args={[0.022, 0.022, 8, 10]} />
      </mesh>
      <mesh position-y={0.42} material={kit.blackSteel}>
        <cylinderGeometry args={[0.13, 0.2, 0.3, 36]} />
      </mesh>
      <mesh geometry={cage} material={kit.blackSteel} />
      {[0.29, 0.16, 0.02, -0.12].map((y, i) => (
        <mesh key={y} position-y={y} rotation-x={Math.PI / 2} material={kit.blackSteel}>
          <torusGeometry args={[0.4 + i * 0.014, 0.015, 8, 56]} />
        </mesh>
      ))}
      <mesh geometry={bulb}>
        <meshBasicMaterial color="#d9731f" transparent opacity={0.42} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={filament}>
        <meshBasicMaterial color={[4.2, 1.9, 0.5]} />
      </mesh>
    </group>
  );
}

const SHADE = [[0.13, 0.34], [0.17, 0.32], [0.2, 0.1], [0.3, -0.06], [0.52, -0.3], [0.68, -0.62]] as const;
const LINING = [[0.17, 0.08], [0.28, -0.08], [0.5, -0.31], [0.66, -0.61]] as const;
/** From the foot of the lamp: elbow, wrist and the way the head points. */
const ELBOW: Position = [0.35, 2.7, -0.25];
const WRIST: Position = [-1.05, 4.2, 0.45];
const HEAD_TILT = 0.42;

/** Black metal desk lamp on two arms. Its beam is in TravelingLights. */
export function TaskLamp({ position }: { position: Position }) {
  const shade = useLathe(SHADE, 56);
  const lining = useLathe(LINING, 56);
  const arms = useMemo(() => {
    const beside = ([x, y, z]: Position, d: number): Position => [x, y, z + d];
    return mergeRods(
      [
        { from: [0, 0.1, 0], to: [0, 0.4, 0], r: 0.09 },
        ...[-0.07, 0.07].flatMap((d) => [
          { from: beside([0, 0.35, 0], d), to: beside(ELBOW, d), r: 0.035 },
          { from: beside(ELBOW, d), to: beside(WRIST, d), r: 0.035 },
        ]),
        // Pins through the joints
        ...[[0, 0.35, 0] as Position, ELBOW, WRIST].map((p) => ({ from: beside(p, -0.13), to: beside(p, 0.13), r: 0.075 })),
      ],
      16,
    );
  }, []);
  useEffect(() => () => arms.dispose(), [arms]);
  return (
    <group position={position}>
      <mesh position-y={0.06} material={kit.blackSteel} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.65, 0.12, 64]} />
      </mesh>
      <mesh geometry={arms} material={kit.blackSteel} castShadow />
      <group position={[WRIST[0], WRIST[1] - 0.2, WRIST[2]]} rotation-z={-HEAD_TILT}>
        <mesh geometry={shade} castShadow>
          <meshPhysicalMaterial color="#121213" roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.2} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={lining}>
          <meshBasicMaterial color={[1.5, 0.95, 0.5]} side={THREE.DoubleSide} />
        </mesh>
        <mesh position-y={-0.3}>
          <sphereGeometry args={[0.17, 24, 20]} />
          <meshBasicMaterial color={[4.5, 3, 1.5]} />
        </mesh>
      </group>
    </group>
  );
}

const GLOW_DOME = [...arc(0, 0.72, 0.68, 0.52, -0.25, Math.PI / 2, 20)] as const;
const DOME_LIGHT = ["#ffe2a0", "#ffd27a", "#f9bb52", "#eda43c"];

/** Small lamp all of milky yellow glass. Its light is in TravelingLights. */
export function GlowLamp({ position }: { position: Position }) {
  return (
    <group position={position}>
      <GlowingGlass points={[[0.36, 0], [0.34, 0.1], [0.24, 0.3], [0.22, 0.62]]} color="#e9b558" stops={DOME_LIGHT} strength={0.7} />
      <GlowingGlass points={GLOW_DOME} color="#e9b558" stops={DOME_LIGHT} strength={0.95} />
    </group>
  );
}

/** Ceiling rail with adjustable spotlights. Each head points at a spot in the room. */
export function TrackLight({ from, to, heads }: { from: Position; to: Position; heads: { x: number; aim: Position }[] }) {
  const [, y, z] = from;
  const turned = useMemo(
    () =>
      heads.map(({ x, aim }) => ({
        x,
        turn: new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, -1, 0),
          new THREE.Vector3(...aim).sub(new THREE.Vector3(x, y - 0.6, z)).normalize(),
        ),
      })),
    [heads, y, z],
  );
  return (
    <>
      <mesh position={[(from[0] + to[0]) / 2, y, z]} material={kit.blackSteel}>
        <boxGeometry args={[to[0] - from[0], 0.14, 0.18]} />
      </mesh>
      {[from[0] + 0.4, to[0] - 0.4].map((x) => (
        <mesh key={x} position={[x, y + 4, z]} material={kit.blackSteel}>
          <cylinderGeometry args={[0.025, 0.025, 8, 10]} />
        </mesh>
      ))}
      {turned.map(({ x, turn }) => (
        <group key={x} position={[x, y - 0.6, z]}>
          <mesh position-y={0.3} material={kit.blackSteel}>
            <cylinderGeometry args={[0.04, 0.04, 0.6, 12]} />
          </mesh>
          <group quaternion={turn}>
            <mesh material={kit.blackSteel}>
              <cylinderGeometry args={[0.24, 0.27, 0.85, 40]} />
            </mesh>
            <mesh position-y={-0.43} rotation-x={Math.PI / 2}>
              <circleGeometry args={[0.21, 32]} />
              <meshBasicMaterial color={[4, 2.7, 1.4]} />
            </mesh>
          </group>
        </group>
      ))}
    </>
  );
}
