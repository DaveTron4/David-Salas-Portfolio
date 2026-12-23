import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTexture } from "./art";
import { kit } from "./kit";
import { useLife } from "./life";
import { mergeBoxes, mergeRods, type Box } from "./merge";
import Part from "./Part";

const [W, H, D]: [number, number, number] = [2.15, 4.5, 4.3];
/** The glass side, and the middle of the glass. */
const SIDE = -W / 2;
const MID_Y = H / 2 + 0.05;

/* Brighter than white, so they glow. Their light on the room is in TravelingLights. */
const PURPLE: [number, number, number] = [1.15, 0.2, 3.4];
const VIOLET: [number, number, number] = [0.4, 0.07, 1.25];

/** Fans on the inside of the back, seen through the glass from the chair, as [height, radius]. */
const FANS = [[3.42, 0.62], [2.02, 0.62]] as const;
const FAN = { x: -0.32, z: -D / 2 + 0.24 };

/** Glow around the fans. */
const glowTexture = () =>
  canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#0a0412";
    g.fillRect(0, 0, w, h);
    for (const [x, y, r, color] of [[0.38, 0.25, 0.55, "#7a2be0"], [0.38, 0.62, 0.55, "#6420c4"]] as const) {
      const glow = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w);
      glow.addColorStop(0, color);
      glow.addColorStop(1, "rgba(20,6,40,0)");
      g.fillStyle = glow;
      g.fillRect(0, 0, w, h);
    }
  });

/** PC tower: walnut strips over a mesh front, and a glass side facing the chair with purple lights behind it. */
export default function Computer({ position, turn = 0 }: { position: [number, number, number]; turn?: number }) {
  const parts = useMemo(() => {
    const count = 11;
    const step = (W - 0.3) / count;
    return {
      slats: mergeBoxes(Array.from({ length: count }, (_, i): Box => ({ size: [step * 0.62, H - 0.62, 0.14], at: [-W / 2 + 0.15 + (i + 0.5) * step, MID_Y, D / 2 + 0.05], bevel: 0.025 }))),
      steel: mergeBoxes([
        ...[-1, 1].flatMap((x) => [-1, 1].map((z): Box => ({ size: [0.3, 0.14, 0.5], at: [x * 0.8, 0.07, z * 1.65], bevel: 0.03 }))),
        { size: [W, 0.12, D], at: [0, 0.2, 0], bevel: 0.03 },
        { size: [W, 0.12, D], at: [0, H - 0.06, 0], bevel: 0.03 },
        { size: [W, H - 0.2, 0.1], at: [0, MID_Y, D / 2 - 0.08], bevel: 0.03 },
        { size: [W, H - 0.2, 0.1], at: [0, MID_Y, -D / 2 + 0.05], bevel: 0.03 },
        { size: [0.06, H - 0.2, D], at: [W / 2 - 0.03, MID_Y, 0], bevel: 0.01 },
        // Power supply cover
        { size: [W - 0.14, 0.72, D - 0.3], at: [0.03, 0.62, 0], bevel: 0.02 },
      ]),
      // Graphics card, cooler, memory
      inside: mergeBoxes([
        { size: [1.15, 0.36, 2.35], at: [0.25, 1.5, -0.4], bevel: 0.05 },
        { size: [0.34, 0.74, 0.74], at: [0.6, 3.15, -0.95], bevel: 0.08 },
        ...[0.02, 0.19, 0.36, 0.53].map((z): Box => ({ size: [0.36, 1.05, 0.07], at: [0.58, 3.1, z - 0.2], bevel: 0.01 })),
      ]),
      hoses: mergeGeometries([-0.12, 0.12].map((k) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.42, 3.15, -0.95 + k], [0.0, 3.3, -0.8 + k], [-0.15, 3.75, -0.35 + k], [0.05, 4.32, 0.1 + k]].map((p) => new THREE.Vector3(...p))), 36, 0.065, 10))),
      bright: mergeGeometries([
        ...FANS.flatMap(([y, r]) => [r, r * 0.3].map((k) => new THREE.TorusGeometry(k, 0.03, 10, 56).translate(FAN.x, y, FAN.z + 0.07))),
        // Strip up the corner behind the glass
        new THREE.BoxGeometry(0.03, H - 1.5, 0.03).translate(0.5, MID_Y + 0.35, FAN.z),
        new THREE.TorusGeometry(0.27, 0.026, 10, 48).rotateY(Math.PI / 2).translate(0.42, 3.15, -0.95),
        ...[0.02, 0.19, 0.36, 0.53].map((z) => new THREE.BoxGeometry(0.05, 1.05, 0.06).translate(0.385, 3.1, z - 0.2)),
        // Edge and end of the graphics card, and a strip along the bottom
        new THREE.BoxGeometry(0.02, 0.05, 2.1).translate(-0.335, 1.6, -0.4),
        new THREE.BoxGeometry(1, 0.05, 0.02).translate(0.25, 1.6, 0.785),
        new THREE.BoxGeometry(0.03, 0.035, D - 0.5).translate(SIDE + 0.09, 1.0, 0),
      ].map((g) => g.toNonIndexed())),
      frames: mergeBoxes(FANS.flatMap(([y, r]): Box[] => [-1, 1].flatMap((s): Box[] => [
        { size: [r * 2 + 0.14, 0.05, 0.14], at: [FAN.x, y + s * (r + 0.05), FAN.z], bevel: 0.01 },
        { size: [0.05, r * 2 + 0.14, 0.14], at: [FAN.x + s * (r + 0.05), y, FAN.z], bevel: 0.01 },
      ]))),
      blades: mergeGeometries(Array.from({ length: 7 }, (_, i) => new THREE.BoxGeometry(0.27, 0.36, 0.014).rotateY(0.5).translate(0, 0.39, 0).rotateZ((i / 7) * Math.PI * 2))),
      // The glass sits on a black border, held by four screws
      border: mergeBoxes([-1, 1].flatMap((s): Box[] => [
        { size: [0.03, 0.11, D - 0.06], at: [SIDE - 0.012, MID_Y + s * (H / 2 - 0.15), 0], bevel: 0.004 },
        { size: [0.03, H - 0.24, 0.11], at: [SIDE - 0.012, MID_Y, s * (D / 2 - 0.09)], bevel: 0.004 },
      ])),
      screws: mergeRods([-1, 1].flatMap((y) => [-1, 1].map((z) => ({ from: [SIDE - 0.02, MID_Y + y * (H / 2 - 0.16), z * (D / 2 - 0.1)] as [number, number, number], to: [SIDE - 0.075, MID_Y + y * (H / 2 - 0.16), z * (D / 2 - 0.1)] as [number, number, number], r: 0.052 }))), 22),
    };
  }, []);
  const glow = useMemo(glowTexture, []);
  useEffect(
    () => () => {
      Object.values(parts).forEach((g) => g.dispose());
      glow.dispose();
    },
    [parts, glow],
  );
  const fans = useRef<(THREE.Mesh | null)[]>([]);
  useLife((t) => fans.current.forEach((fan, i) => fan && (fan.rotation.z = t * 5 + i)));
  return (
    <group position={position} rotation-y={turn}>
      <mesh geometry={parts.steel} material={kit.blackSteel} castShadow receiveShadow />
      <mesh geometry={parts.slats} material={kit.slatWood} castShadow receiveShadow />
      {[parts.inside, parts.frames, parts.border].map((geometry, i) => (
        <mesh key={i} geometry={geometry} material={kit.blackPlastic} receiveShadow />
      ))}
      <mesh geometry={parts.hoses} material={kit.vinyl} />
      <mesh geometry={parts.screws} material={kit.nickel} castShadow />
      <mesh geometry={parts.bright}>
        <meshBasicMaterial color={PURPLE} />
      </mesh>
      {FANS.map(([y], i) => (
        <mesh key={y} ref={(mesh) => void (fans.current[i] = mesh)} geometry={parts.blades} position={[FAN.x, y, FAN.z]}>
          <meshBasicMaterial color={VIOLET} transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, MID_Y, -D / 2 + 0.11]}>
        <planeGeometry args={[W - 0.12, H - 0.4]} />
        <meshBasicMaterial map={glow} color={[1.5, 1.5, 1.5]} />
      </mesh>
      {/* Smoked glass, and what it reflects */}
      <mesh position={[SIDE - 0.02, MID_Y, 0]} rotation-y={-Math.PI / 2} renderOrder={1}>
        <planeGeometry args={[D - 0.2, H - 0.36]} />
        <meshBasicMaterial color="#120a1c" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <mesh position={[SIDE - 0.022, MID_Y, 0]} rotation-y={-Math.PI / 2} material={kit.sheen} renderOrder={2}>
        <planeGeometry args={[D - 0.2, H - 0.36]} />
      </mesh>
      {/* Power button and ports along the top edge */}
      <mesh position={[0.72, H + 0.005, D / 2 - 0.3]} material={kit.brass}>
        <cylinderGeometry args={[0.09, 0.09, 0.03, 32]} />
      </mesh>
      {[0.42, 0.18].map((x) => (
        <Part key={x} size={[0.15, 0.012, 0.07]} bevel={0.003} position={[x, H + 0.003, D / 2 - 0.3]} material={kit.interior} />
      ))}
    </group>
  );
}
