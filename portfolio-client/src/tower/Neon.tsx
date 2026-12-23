import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTexture } from "./art";
import { kit } from "./kit";
import { NAME_Y, WALL_Z } from "./layout";
import { flicker, time } from "./life";
import { mergeRods } from "./merge";
import Part from "./Part";

type Point = [number, number];
/** One bent tube, from corner to corner with a rounding radius at each. */
type Stroke = { at: Point[]; round?: number; closed?: boolean } | { arc: [cx: number, cy: number, rx: number, ry: number, from: number, to: number] } | { curve: Point[] };

/** Letters as single lines, in a box one unit high. */
const GLYPHS: Record<string, { w: number; strokes: Stroke[] }> = {
  D: { w: 0.62, strokes: [{ curve: [[0, 0.5], [0, 0.93], [0.05, 1], [0.24, 1], [0.5, 0.88], [0.62, 0.5], [0.5, 0.12], [0.24, 0], [0.05, 0], [0, 0.07], [0, 0.5]] }] },
  A: { w: 0.66, strokes: [{ at: [[0, 0], [0.33, 1], [0.66, 0]], round: 0.09 }, { at: [[0.14, 0.32], [0.52, 0.32]] }] },
  V: { w: 0.66, strokes: [{ at: [[0, 1], [0.33, 0], [0.66, 1]], round: 0.09 }] },
  I: { w: 0, strokes: [{ at: [[0, 0], [0, 1]] }] },
  S: { w: 0.54, strokes: [{ curve: [[0.53, 0.83], [0.43, 0.96], [0.27, 1], [0.08, 0.93], [0.02, 0.75], [0.1, 0.59], [0.27, 0.51], [0.45, 0.42], [0.53, 0.25], [0.46, 0.07], [0.27, 0], [0.1, 0.04], [0, 0.18]] }] },
  L: { w: 0.48, strokes: [{ at: [[0, 1], [0, 0], [0.48, 0]], round: 0.1 }] },
  C: { w: 0.62, strokes: [{ arc: [0.34, 0.5, 0.34, 0.5, 0.95, Math.PI * 2 - 0.95] }] },
  R: { w: 0.56, strokes: [{ curve: [[0, 0], [0, 0.45], [0, 0.93], [0.05, 1], [0.3, 1], [0.5, 0.92], [0.55, 0.74], [0.48, 0.55], [0.28, 0.47], [0.06, 0.47]] }, { at: [[0.28, 0.46], [0.56, 0]] }] },
};
const GAP = 0.27;
const SPACE = 0.5;

/** Points along a stroke, close enough together to look smooth. */
function trace(stroke: Stroke): THREE.Vector2[] {
  const path = new THREE.Path();
  if ("curve" in stroke) return new THREE.SplineCurve(stroke.curve.map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(48);
  if ("arc" in stroke) {
    const [cx, cy, rx, ry, from, to] = stroke.arc;
    path.absellipse(cx, cy, rx, ry, from, to, false);
    return path.getSpacedPoints(40);
  }
  const { at, round = 0 } = stroke;
  path.moveTo(...at[0]);
  for (let i = 1; i < at.length - 1; i++) {
    const corner = new THREE.Vector2(...at[i]);
    const toward = (p: Point) => new THREE.Vector2(...p).sub(corner).setLength(round).add(corner);
    const [a, b] = [toward(at[i - 1]), toward(at[i + 1])];
    path.lineTo(a.x, a.y);
    path.quadraticCurveTo(corner.x, corner.y, b.x, b.y);
  }
  path.lineTo(...at[at.length - 1]);
  return path.getSpacedPoints(36);
}

const LAYOUTS = {
  wide: { lines: ["DAVID SALAS CARRASCAL"], cap: 0.78, leading: 0 },
  stacked: { lines: ["DAVID", "SALAS", "CARRASCAL"], cap: 0.57, leading: 1.5 },
};

/** Traces of the whole sign in scene units, centered on (0, 0). */
function layOut({ lines, cap, leading }: (typeof LAYOUTS)["wide"]) {
  const traces: THREE.Vector2[][] = [];
  let widest = 0;
  lines.forEach((line, row) => {
    const width = [...line].reduce((sum, c) => sum + (c === " " ? SPACE : GLYPHS[c].w + GAP), -GAP);
    widest = Math.max(widest, width * cap);
    let x = -width / 2;
    const y = ((lines.length - 1) / 2 - row) * leading - 0.5;
    for (const c of line) {
      if (c === " ") {
        x += SPACE;
        continue;
      }
      for (const stroke of GLYPHS[c].strokes) traces.push(trace(stroke).map((p) => new THREE.Vector2((p.x + x) * cap, (p.y + y) * cap)));
      x += GLYPHS[c].w + GAP;
    }
  });
  return { traces, width: widest, height: ((lines.length - 1) * leading + 1) * cap };
}

const TUBE = 0.052;

/** How a glass tube looks end to end: nearly white in the middle, red at its edges. */
const tubeShade = () =>
  canvasTexture(128, 128, (g, w) => {
    const glow = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    ["#fff1ea", "#ffd9cd", "#ff9a86", "#ff4a35", "#d3170c"].forEach((c, i) => glow.addColorStop([0, 0.42, 0.66, 0.86, 1][i], c));
    g.fillStyle = glow;
    g.fillRect(0, 0, w, w);
  });

const MARGIN = 2;
/** Light the tubes throw on the wall. */
const haloTexture = ({ traces, width, height }: ReturnType<typeof layOut>) => {
  const scale = 1024 / (width + MARGIN * 2);
  return canvasTexture(1024, Math.round((height + MARGIN * 2) * scale), (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    g.lineCap = g.lineJoin = "round";
    // Drawn off to the side so that only the blurred shadow lands on the picture
    for (const [blur, alpha, line] of [[1.35, 0.55, 0.3], [0.62, 0.6, 0.16], [0.2, 0.75, 0.09]]) {
      g.shadowColor = `rgba(255,38,18,${alpha})`;
      g.shadowBlur = blur * scale;
      g.shadowOffsetX = w * 2;
      g.lineWidth = line * scale;
      g.strokeStyle = "#fff";
      g.beginPath();
      for (const points of traces) points.forEach((p, i) => g[i ? "lineTo" : "moveTo"](w / 2 + p.x * scale - w * 2, h / 2 - p.y * scale));
      g.stroke();
    }
  });
};

/** David's name as a red neon sign on clear acrylic. Its light is in TravelingLights. */
export default function Neon({ stacked }: { stacked: boolean }) {
  const parts = useMemo(() => {
    const sign = layOut(LAYOUTS[stacked ? "stacked" : "wide"]);
    const tubes = mergeGeometries(
      sign.traces.flatMap((points) => {
        const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, p.y, 0)));
        const caps = [points[0], points[points.length - 1]].map((p) => new THREE.SphereGeometry(TUBE, 14, 10).translate(p.x, p.y, 0));
        return [new THREE.TubeGeometry(curve, points.length, TUBE, 10), ...caps];
      }),
    );
    const [halfW, halfH] = [sign.width / 2 + 0.55, sign.height / 2 + 0.5];
    const wires = mergeRods([
      ...[-1, 1].map((side) => ({ from: [side * (halfW - 0.4), halfH - 0.12, 0] as [number, number, number], to: [side * (halfW - 0.4), halfH + 12, 0] as [number, number, number], r: 0.012 })),
      // Standoffs holding each tube to the acrylic
      ...sign.traces.map((points) => {
        const p = points[Math.floor(points.length * 0.55)];
        return { from: [p.x, p.y, 0.02] as [number, number, number], to: [p.x, p.y, 0.16] as [number, number, number], r: 0.022 };
      }),
    ]);
    const cord = new THREE.CatmullRomCurve3([[halfW - 0.4, halfH - 0.3, -0.05], [halfW - 0.36, halfH + 0.6, -0.05], [halfW - 0.4, halfH + 12, -0.05]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    return { sign, tubes, wires, cord, size: [halfW * 2, halfH * 2, 0.05] as [number, number, number], halo: haloTexture(sign), shade: tubeShade() };
  }, [stacked]);
  useEffect(() => () => [parts.tubes, parts.wires, parts.halo, parts.shade].forEach((p) => p.dispose()), [parts]);

  const tube = useRef<THREE.MeshMatcapMaterial>(null!);
  const halo = useRef<THREE.MeshBasicMaterial>(null!);
  useFrame(() => {
    const level = flicker(time.value);
    tube.current.color.setScalar(2.1 * level);
    halo.current.color.setScalar(0.95 * level);
  });

  return (
    <group position={[0, NAME_Y, WALL_Z]}>
      <mesh position-z={0.03} renderOrder={1}>
        <planeGeometry args={[parts.sign.width + MARGIN * 2, parts.sign.height + MARGIN * 2]} />
        <meshBasicMaterial ref={halo} map={parts.halo} blending={THREE.AdditiveBlending} transparent depthWrite={false} />
      </mesh>
      <group position-z={0.35}>
        <Part size={parts.size} bevel={0.02} material={kit.acrylic} castShadow={false} receiveShadow={false} renderOrder={2} />
        <mesh geometry={parts.wires} material={kit.nickel} />
        <mesh material={kit.blackPlastic}>
          <tubeGeometry args={[parts.cord, 30, 0.03, 8]} />
        </mesh>
        <mesh geometry={parts.tubes} position-z={0.18}>
          <meshMatcapMaterial ref={tube} matcap={parts.shade} />
        </mesh>
      </group>
    </group>
  );
}
