import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { glowTexture } from "./art";
import { kit } from "./kit";
import { shadowIn } from "./layout";
import { useLife } from "./life";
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
export function BubbleLamp({ position, scale = 1, shadows }: { position: Position; scale?: number; shadows: boolean }) {
  return (
    <group position={position} scale={scale}>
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

const SHROOM_STEM = [[0, 0], [0.74, 0], [0.76, 0.05], [0.7, 0.11], [0.2, 0.15], [0.16, 0.22], [0.16, 2.3], [0.24, 2.4], [0, 2.42]] as const;
const SHROOM_GLASS = [[0.2, 2.34], ...arc(0, 3, 0.86, 0.66, -Math.PI / 2 + 0.25, 0, 14)] as const;
const SHROOM_CAP = [...arc(0, 3, 0.92, 0.72, 0, Math.PI / 2, 18)] as const;
const SHROOM_GLOW = ["#ffe9b8", "#ffdc96", "#ffcf7a"];

/** Yellow steel lamp with a milk glass bowl under its cap. */
export function MushroomLamp({ position, scale = 1 }: { position: Position; scale?: number }) {
  const stem = useLathe(SHROOM_STEM, 48);
  const cap = useLathe(SHROOM_CAP, 64);
  return (
    <group position={position} scale={scale}>
      {[stem, cap].map((geometry, i) => (
        <mesh key={i} geometry={geometry} castShadow receiveShadow>
          <meshPhysicalMaterial color="#e9ac12" roughness={0.35} clearcoat={0.6} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <GlowingGlass points={SHROOM_GLASS} color="#fff2d8" stops={SHROOM_GLOW} strength={0.95} />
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

/** Length of the pendants' cords, which is also how far up they swing from. */
const DROP = 9;

/** Cage pendant with a filament bulb on a dimmer. The origin is the middle of the bulb. */
export function Pendant({ position }: { position: THREE.Vector3 }) {
  const swing = useRef<THREE.Group>(null!);
  useLife((t) => {
    swing.current.rotation.z = Math.sin(t * 0.55 + position.x * 0.8) * 0.0035;
  });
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
    <group ref={swing} position={[position.x, position.y + DROP, position.z]}>
    <group position-y={-DROP}>
      <mesh position-y={1.12 + (DROP - 1.12) / 2} material={kit.blackPlastic}>
        <cylinderGeometry args={[0.022, 0.022, DROP - 1.12, 10]} />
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
    </group>
  );
}

const DESK_FOOT = [[0, 0], [0.7, 0], [0.73, 0.03], [0.73, 0.13], [0.69, 0.18], [0.62, 0.2], [0.1, 0.21], [0.085, 0.24], [0.085, 0.44], [0, 0.45]] as const;
const DESK_DOME = [...arc(0, 0, 0.74, 0.7, 0, Math.PI / 2 - 0.2, 26), [0.15, 0.72], [0.15, 0.8], [0, 0.8]] as const;
const DESK_LINING = [...arc(0, 0, 0.715, 0.67, 0.02, Math.PI / 2 - 0.05, 22)] as const;

/** Architect's lamp: two sprung arms on a heavy round foot. `head` is its bulb. Its beam is in TravelingLights. */
export function DeskLamp({ position, head }: { position: Position; head: Position }) {
  const foot = useLathe(DESK_FOOT, 72);
  const dome = useLathe(DESK_DOME, 72);
  const lining = useLathe(DESK_LINING, 56);
  const [hx, hy, hz] = head;
  /** How far out the bulb is. Everything below lies in the plane through it, with x pointing its way. */
  const reach = Math.hypot(hx, hz);
  const { bars, joints, springs, wires } = useMemo(() => {
    const [hip, elbow, wrist] = [[0, 0.5], [-0.62, 2.55], [reach - 0.74, hy + 0.86]];
    const bars: Parameters<typeof mergeRods>[0] = [];
    const joints: typeof bars = [];
    const springs: THREE.BufferGeometry[] = [];
    for (const [a, b] of [[hip, elbow], [elbow, wrist]]) {
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const length = Math.hypot(dx, dy);
      const [nx, ny] = [-dy / length, dx / length];
      const along = (t: number, off: number, z: number): Position => [a[0] + dx * t + nx * off, a[1] + dy * t + ny * off, z];
      // Two pairs of thin bars per arm
      for (const z of [-0.085, 0.085]) for (const off of [-0.075, 0.075]) bars.push({ from: along(0.02, off, z), to: along(0.98, off, z), r: 0.021 });
      for (const t of [0.4, 0.98]) bars.push({ from: along(t, 0, -0.11), to: along(t, 0, 0.11), r: 0.024 });
      const coil = new THREE.CatmullRomCurve3(
        Array.from({ length: 27 * 6 + 1 }, (_, i) => {
          const turn = (i / 6) * Math.PI * 2;
          const [x, y] = along(0.08 + (i / (27 * 6)) * 0.32, Math.cos(turn) * 0.04, 0);
          return new THREE.Vector3(x, y, Math.sin(turn) * 0.04);
        }),
      );
      springs.push(new THREE.TubeGeometry(coil, 27 * 8, 0.0085, 5));
    }
    for (const [x, y] of [hip, elbow, wrist]) joints.push({ from: [x, y, -0.15], to: [x, y, 0.15], r: 0.07 });
    joints.push({ from: [elbow[0], elbow[1], 0.15], to: [elbow[0], elbow[1], 0.24], r: 0.055 });
    // From the wrist to the back of the head
    bars.push({ from: [wrist[0], wrist[1], 0], to: [reach - 0.36, hy + 0.74, 0], r: 0.045 });
    const wire = (points: number[][]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 40, 0.024, 8);
    return {
      bars: mergeRods(bars, 12),
      joints: mergeRods(joints, 24),
      springs: mergeGeometries(springs),
      wires: mergeGeometries([
        // The cord runs inside the arms and loops out at each joint
        wire([[elbow[0] + 0.06, elbow[1] - 0.45, 0], [elbow[0] - 0.12, elbow[1] - 0.12, 0], [elbow[0] - 0.16, elbow[1] + 0.2, 0], [elbow[0] + 0.12, elbow[1] + 0.36, 0], [elbow[0] + 0.32, elbow[1] + 0.32, 0]]),
        wire([[wrist[0] - 0.3, wrist[1] - 0.28, 0], [wrist[0] - 0.16, wrist[1] + 0.12, 0], [wrist[0] + 0.12, wrist[1] + 0.3, 0], [wrist[0] + 0.38, wrist[1] + 0.12, 0], [reach - 0.33, hy + 0.74, 0]]),
      ]),
    };
  }, [reach, hy]);
  useEffect(() => () => [bars, joints, springs, wires].forEach((g) => g.dispose()), [bars, joints, springs, wires]);
  return (
    <group position={position} rotation-y={-Math.atan2(hz, hx)}>
      <mesh geometry={foot} material={kit.satin} castShadow receiveShadow />
      <mesh geometry={bars} material={kit.satin} castShadow receiveShadow />
      <mesh geometry={springs} material={kit.satin} />
      {[joints, wires].map((geometry, i) => (
        <mesh key={i} geometry={geometry} material={kit.blackPlastic} castShadow />
      ))}
      <group position={[reach, hy, 0]} rotation-z={0.42}>
        <mesh geometry={dome} material={kit.satin} castShadow />
        <mesh geometry={lining}>
          <meshBasicMaterial color={[1.25, 0.86, 0.5]} side={THREE.DoubleSide} />
        </mesh>
        <mesh position-y={0.76} material={kit.blackPlastic} castShadow>
          <cylinderGeometry args={[0.17, 0.17, 0.2, 28]} />
        </mesh>
        {/* Handle to aim it by */}
        <mesh position={[0.1, 0.02, 0.8]} rotation-x={1.05} material={kit.satin}>
          <cylinderGeometry args={[0.02, 0.02, 0.34, 10]} />
        </mesh>
        <mesh position-y={0.14}>
          <sphereGeometry args={[0.2, 24, 20]} />
          <meshBasicMaterial color={[4.5, 3.1, 1.6]} />
        </mesh>
      </group>
    </group>
  );
}

const POT_TOP = [...arc(0, 0.1, 1.02, 0.98, 0, Math.PI / 2, 26)] as const;
const POT_LOW = [...arc(0, 0, 0.6, 0.58, -Math.PI / 2, 0, 20)] as const;

/** Two enameled half globes on an arm. The origin is the bulb between them; its light is in TravelingLights. */
export function WallLamp({ position, reach }: { position: Position; reach: number }) {
  const top = useLathe(POT_TOP, 72);
  const low = useLathe(POT_LOW, 56);
  const enamel = <meshPhysicalMaterial color="#e0491c" roughness={0.25} clearcoat={0.9} clearcoatRoughness={0.1} side={THREE.DoubleSide} />;
  const arm = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [[0, 0.7, -reach + 0.05], [0, 0.72, -reach + 0.35], [0, 1.25, -reach * 0.55], [0, 1.5, -0.2], [0, 1.4, 0], [0, 1.05, 0]].map((p) => new THREE.Vector3(...(p as Position))),
      ),
    [reach],
  );
  return (
    <group position={position}>
      <mesh geometry={top} castShadow>{enamel}</mesh>
      <mesh geometry={low} position-y={-0.12} castShadow>{enamel}</mesh>
      <mesh rotation-x={Math.PI / 2}>
        <circleGeometry args={[0.99, 48]} />
        <meshBasicMaterial color={[2.6, 1.5, 0.7]} side={THREE.DoubleSide} />
      </mesh>
      <mesh material={kit.polished} castShadow>
        <tubeGeometry args={[arm, 50, 0.05, 14]} />
      </mesh>
      <mesh position={[0, 0.7, -reach + 0.05]} rotation-x={Math.PI / 2} material={kit.polished} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.09, 40]} />
      </mesh>
    </group>
  );
}

const MINI = [...arc(0, 0, 0.5, 0.42, 0, Math.PI / 2, 16)] as const;

/** Little enameled shade that hangs just under a shelf. Its light is in TravelingLights. */
export function MiniLamp({ position, color }: { position: Position; color: string }) {
  const shade = useLathe(MINI, 48);
  return (
    <group position={position}>
      <mesh geometry={shade} castShadow>
        <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={0.55} material={kit.polished}>
        <cylinderGeometry args={[0.05, 0.05, 0.3, 16]} />
      </mesh>
      <mesh position-y={0.06}>
        <sphereGeometry args={[0.2, 20, 16]} />
        <meshBasicMaterial color={[4.4, 3, 1.4]} />
      </mesh>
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
