import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { canvasTexture } from "./art";
import { kit } from "./kit";
import { mergeBoxes, mergeRods, type Box } from "./merge";
import Part from "./Part";

const COLORS = { cream: "#e9e0c8", wine: "#6f1a26", black: "#1b1b1d", teal: "#1f7a70", yellow: "#d9b45a", red: "#c23a2a" };
type Tone = keyof typeof COLORS;

/** One key is 1u wide. Each row: [width, color] or a gap. */
const u = 0.19;
const fill = (n: number, tone: Tone): [number, Tone][] => Array.from({ length: n }, () => [1, tone]);
const gap = (w: number): [number, null] => [w, null];
const ROWS: [number, Tone | null][][] = [
  [[1, "cream"], gap(0.5), ...fill(4, "wine"), gap(0.33), ...fill(2, "cream"), [1, "yellow"], [1, "cream"], gap(0.33), ...fill(4, "wine"), gap(0.34), [1, "yellow"], [1, "red"], [1, "teal"]],
  [...fill(10, "cream"), ...fill(3, "wine"), [2, "yellow"], gap(0.5), ...fill(3, "black")],
  [[1.5, "cream"], ...fill(12, "cream"), [1.5, "wine"], gap(0.5), ...fill(3, "black")],
  [[1.75, "red"], ...fill(9, "cream"), ...fill(2, "wine"), [2.25, "yellow"]],
  [[2.25, "black"], ...fill(7, "cream"), ...fill(3, "wine"), [2.75, "cream"], gap(1.5), [1, "teal"]],
  [[1.25, "black"], [1.25, "cream"], [1.25, "black"], [6.25, "black"], [1.25, "black"], [1.25, "cream"], [1.25, "black"], [1.25, "black"], gap(0.5), ...fill(3, "teal")],
];
const [LEFT, TOP] = [-1.76, -0.62];
const BODY: [number, number, number] = [3.84, 0.24, 1.42];

const labels = () =>
  canvasTexture(1024, 190, (g, w, h) => {
    g.fillStyle = "#cfc8b4";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#6f6a5c";
    for (const y of [0.3, 0.44, 0.58, 0.72]) g.fillRect(w * 0.03, h * y, w * 0.94, h * 0.035);
  });

/** Retro mechanical keyboard with a wrist rest and a coiled cable that runs back to (0, 0, -2.4). */
export default function Keyboard({ position, turn = 0 }: { position: [number, number, number]; turn?: number }) {
  const rest = useMemo(labels, []);
  const { keys, metal, lead, coil, plugs } = useMemo(() => {
    const groups = {} as Record<Tone, Box[]>;
    ROWS.forEach((row, r) => {
      let x = LEFT;
      for (const [width, tone] of row) {
        if (tone) {
          const z = TOP + r * u + (r ? 0.05 : 0) + u / 2;
          (groups[tone] ??= []).push(
            { size: [width * u - 0.018, 0.13, u - 0.018], at: [x + (width * u) / 2, 0.3, z], bevel: 0.022 },
            // Dished top, a little smaller than the base
            { size: [width * u - 0.052, 0.045, u - 0.055], at: [x + (width * u) / 2, 0.372, z - 0.008], bevel: 0.016 },
          );
        }
        x += width * u;
      }
    });
    const along = new THREE.CatmullRomCurve3([[-1.05, 0.15, -1.1], [-0.95, 0.15, -1.5], [-0.35, 0.15, -1.62], [0.35, 0.15, -1.5], [0.75, 0.15, -1.75], [0.6, 0.15, -2.4]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    // A helix around that path
    const turns = 30;
    const helix = Array.from({ length: turns * 14 + 1 }, (_, i) => {
      const t = i / (turns * 14);
      const at = along.getPointAt(t);
      const forward = along.getTangentAt(t);
      const side = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
      const a = t * turns * Math.PI * 2;
      return at.addScaledVector(side, Math.cos(a) * 0.095).add(new THREE.Vector3(0, Math.sin(a) * 0.095, 0));
    });
    return {
      keys: (Object.entries(groups) as [Tone, Box[]][]).map(([tone, boxes]) => ({ tone, geometry: mergeBoxes(boxes) })),
      metal: mergeRods([
        { from: [-1.24, 0.14, -0.98], to: [-1.08, 0.14, -1.12], r: 0.07 },
        { from: [-1.35, 0.14, -0.7], to: [-1.35, 0.14, -0.78], r: 0.05 },
        ...[-1, 1].map((side) => ({ from: [side * 1.9, 0.12, 0.62] as [number, number, number], to: [side * 2.02, 0.12, 0.62] as [number, number, number], r: 0.05 })),
      ], 20),
      lead: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.35, 0.14, -0.74], [-1.36, 0.14, -0.88], [-1.24, 0.14, -0.98]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 20, 0.034, 10),
      coil: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), turns * 18, 0.034, 7),
      plugs: mergeBoxes([-1, 1].flatMap((side): Box[] => [{ size: [0.05, 0.14, 0.7], at: [side * (BODY[0] / 2 + 0.01), 0.14, -0.1], bevel: 0.015 }])),
    };
  }, []);
  useEffect(() => () => [rest, metal, lead, coil, plugs, ...keys.map((k) => k.geometry)].forEach((g) => g.dispose()), [rest, metal, lead, coil, plugs, keys]);
  const shell = <meshStandardMaterial color="#cfc8b4" roughness={0.6} />;
  return (
    <group position={position} rotation={[0.045, turn, 0]}>
      <Part size={BODY} bevel={0.05} position={[0, 0.13, 0]}>{shell}</Part>
      <Part size={[BODY[0] - 0.24, 0.02, 1.3]} position={[0.03, 0.246, 0]} material={kit.blackPlastic} />
      {keys.map(({ tone, geometry }) => (
        <mesh key={tone} geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial color={COLORS[tone]} roughness={0.55} />
        </mesh>
      ))}
      <Part size={[BODY[0], 0.19, 0.62]} bevel={0.05} position={[0, 0.1, 1.04]}>{shell}</Part>
      <mesh position={[0, 0.197, 1.04]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[BODY[0] - 0.16, 0.52]} />
        <meshStandardMaterial map={rest} roughness={0.6} />
      </mesh>
      <mesh geometry={metal} material={kit.nickel} castShadow />
      <mesh geometry={plugs} material={kit.casingDark} />
      <mesh geometry={lead} castShadow>
        <meshStandardMaterial color="#c4323a" roughness={0.6} />
      </mesh>
      <mesh geometry={coil} castShadow>
        <meshStandardMaterial color="#13694a" roughness={0.5} />
      </mesh>
    </group>
  );
}
