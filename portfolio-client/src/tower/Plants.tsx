import { useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTexture } from "./art";
import { kit } from "./kit";
import { seeded } from "./random";

type Leaf = "monstera" | "pothos" | "frond" | "blade";
type Ctx = CanvasRenderingContext2D;

const BLUR = "#2f5a2c";

function veins(g: Ctx, w: number, h: number, color: string, count: number) {
  g.strokeStyle = color;
  g.lineWidth = w * 0.014;
  g.beginPath();
  g.moveTo(w / 2, h);
  g.lineTo(w / 2, h * 0.04);
  g.stroke();
  g.lineWidth = w * 0.006;
  for (let i = 1; i < count; i++)
    for (const side of [-1, 1]) {
      const y = h * (0.12 + (i / count) * 0.78);
      g.beginPath();
      g.moveTo(w / 2, y);
      g.quadraticCurveTo(w * (0.5 + side * 0.24), y - h * 0.03, w * (0.5 + side * 0.48), y - h * 0.13);
      g.stroke();
    }
}

/** Leaves are drawn pointing up, stalk at the bottom edge. */
const LEAVES: Record<Leaf, { size: [number, number]; draw: (g: Ctx, w: number, h: number) => void }> = {
  monstera: {
    size: [384, 420],
    draw(g, w, h) {
      const heart = () => {
        g.beginPath();
        g.moveTo(w / 2, h * 0.86);
        g.bezierCurveTo(w * 0.36, h * 1.05, 0, h * 0.92, w * 0.02, h * 0.56);
        g.bezierCurveTo(w * 0.04, h * 0.24, w * 0.32, h * 0.12, w / 2, 0);
        g.bezierCurveTo(w * 0.68, h * 0.12, w * 0.96, h * 0.24, w * 0.98, h * 0.56);
        g.bezierCurveTo(w, h * 0.92, w * 0.64, h * 1.05, w / 2, h * 0.86);
      };
      const shade = g.createLinearGradient(0, 0, w, 0);
      ["#2c6335", "#3f7f3f", "#24562f", "#3a773b"].forEach((c, i) => shade.addColorStop([0, 0.49, 0.51, 1][i], c));
      g.fillStyle = shade;
      heart();
      g.fill();
      g.save();
      heart();
      g.clip();
      veins(g, w, h, "#7fae62", 7);
      g.restore();
      // Splits between the ribs
      g.globalCompositeOperation = "destination-out";
      g.lineCap = "round";
      for (let i = 0; i < 4; i++)
        for (const side of [-1, 1]) {
          const y = h * (0.33 + i * 0.145);
          g.beginPath();
          g.moveTo(w * (0.5 + side * 0.26), y);
          g.quadraticCurveTo(w * (0.5 + side * 0.4), y - h * 0.03, w * (0.5 + side * 0.6), y - h * 0.12);
          g.lineWidth = h * 0.024;
          g.stroke();
          g.beginPath();
          g.moveTo(w * (0.5 + side * 0.4), y - h * 0.035);
          g.lineTo(w * (0.5 + side * 0.62), y - h * 0.16);
          g.lineTo(w * (0.5 + side * 0.62), y - h * 0.09);
          g.fill();
        }
      g.globalCompositeOperation = "source-over";
    },
  },
  pothos: {
    size: [192, 224],
    draw(g, w, h) {
      g.fillStyle = "#4d8a3a";
      g.beginPath();
      g.moveTo(w / 2, h * 0.9);
      g.bezierCurveTo(w * 0.3, h * 1.06, w * 0.02, h * 0.86, w * 0.06, h * 0.56);
      g.bezierCurveTo(w * 0.1, h * 0.28, w * 0.36, h * 0.16, w / 2, 0);
      g.bezierCurveTo(w * 0.64, h * 0.16, w * 0.9, h * 0.28, w * 0.94, h * 0.56);
      g.bezierCurveTo(w * 0.98, h * 0.86, w * 0.7, h * 1.06, w / 2, h * 0.9);
      g.fill();
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "rgba(196,214,110,.55)";
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.ellipse(w * (0.2 + ((i * 37) % 62) / 100), h * (0.25 + ((i * 23) % 60) / 100), w * 0.05, h * 0.09, 0.4 * (i % 3), 0, 7);
        g.fill();
      }
      veins(g, w, h, "#a9c878", 6);
      g.globalCompositeOperation = "source-over";
    },
  },
  frond: {
    size: [320, 768],
    draw(g, w, h) {
      g.lineCap = "round";
      for (let i = 0; i < 44; i++) {
        const t = i / 43;
        const y = h * (0.03 + t * 0.84);
        const reach = w * 0.47 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.8)) ** 0.7;
        for (const side of [-1, 1]) {
          g.fillStyle = i % 3 ? "#467f3a" : "#5a9444";
          g.beginPath();
          g.moveTo(w / 2, y + 7);
          g.quadraticCurveTo(w / 2 + side * reach * 0.5, y - 22, w / 2 + side * reach, y - h * 0.028);
          g.quadraticCurveTo(w / 2 + side * reach * 0.5, y - 2, w / 2, y - 7);
          g.fill();
        }
      }
      g.strokeStyle = "#8ba85a";
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(w / 2, h);
      g.lineTo(w / 2, h * 0.02);
      g.stroke();
    },
  },
  blade: {
    size: [96, 640],
    draw(g, w, h) {
      const outline = () => {
        g.beginPath();
        g.moveTo(w * 0.25, h);
        g.quadraticCurveTo(-w * 0.12, h * 0.4, w / 2, 0);
        g.quadraticCurveTo(w * 1.12, h * 0.4, w * 0.75, h);
      };
      g.fillStyle = "#d3cf7c";
      outline();
      g.fill();
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "#2f5f40";
      g.beginPath();
      g.moveTo(w * 0.32, h);
      g.quadraticCurveTo(w * 0.04, h * 0.42, w / 2, h * 0.04);
      g.quadraticCurveTo(w * 0.96, h * 0.42, w * 0.68, h);
      g.fill();
      g.strokeStyle = "rgba(150,178,130,.5)";
      g.lineWidth = 4;
      for (let y = 20; y < h; y += 26) {
        g.beginPath();
        g.moveTo(0, y);
        g.quadraticCurveTo(w / 2, y + 16, w, y - 4);
        g.stroke();
      }
      g.globalCompositeOperation = "source-over";
    },
  },
};

const materials: Partial<Record<Leaf, THREE.Material>> = {};
function leafMaterial(kind: Leaf) {
  const { size, draw } = LEAVES[kind];
  if (materials[kind]) return materials[kind];
  const map = canvasTexture(size[0], size[1], (g, w, h) => {
    // Nearly clear green underneath, so the cut edges don't pick up black.
    g.fillStyle = BLUR;
    g.globalAlpha = 0.02;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
    draw(g, w, h);
  });
  // Stronger filtering breaks cut edges into a comb on leaves seen from the side.
  map.anisotropy = 1;
  return (materials[kind] = new THREE.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 2,
    alphaTest: 0.5,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    roughness: 0.42,
  }));
}

/** A leaf on a curved spine: leaves the base at `lean` from vertical and bends by `curl`. */
function leafGeometry(length: number, width: number, lean: number, curl: number, fold: number) {
  const rows = 9;
  const geometry = new THREE.PlaneGeometry(1, 1, 4, rows);
  const position = geometry.attributes.position;
  const spine: { y: number; z: number; angle: number }[] = [];
  let [y, z] = [0, 0];
  for (let i = 0; i <= rows; i++) {
    const angle = lean + (curl * i) / rows;
    spine.push({ y, z, angle });
    y += (Math.cos(angle) * length) / rows;
    z += (Math.sin(angle) * length) / rows;
  }
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const s = spine[Math.round((position.getY(i) + 0.5) * rows)];
    // Both halves rise a little from the midrib.
    const lift = Math.abs(x) * width * fold;
    position.setXYZ(i, x * width, s.y + Math.sin(s.angle) * lift, s.z - Math.cos(s.angle) * lift);
  }
  geometry.computeVertexNormals();
  return geometry;
}

interface Growth {
  leaves: THREE.BufferGeometry[];
  stems: THREE.BufferGeometry[];
}
const vector = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Split leaves on long stalks. */
function growMonstera(seed: number, size: number, count: number): Growth {
  const random = seeded(seed);
  const growth: Growth = { leaves: [], stems: [] };
  for (let i = 0; i < count; i++) {
    const yaw = (i * 2.4 + random(-0.3, 0.3)) % (Math.PI * 2);
    const t = i / count;
    const height = size * (1.15 - t * 0.75 + random(-0.08, 0.08));
    const reach = size * (0.2 + t * 0.55);
    const tip = vector(Math.sin(yaw) * reach, height, Math.cos(yaw) * reach);
    const curve = new THREE.QuadraticBezierCurve3(vector(0, -0.1, 0), vector(tip.x * 0.25, height * 0.8, tip.z * 0.25), tip);
    growth.stems.push(new THREE.TubeGeometry(curve, 12, size * 0.014, 6));
    const leaf = leafGeometry(size * random(0.62, 0.8), size * random(0.6, 0.74), random(2, 2.45), random(0.1, 0.5), 0.12);
    leaf.rotateY(yaw).translate(tip.x, tip.y, tip.z);
    growth.leaves.push(leaf);
  }
  return growth;
}

/** Heart leaves along vines that hang over the rim. */
function growPothos(seed: number, size: number, count: number, drop: number): Growth {
  const random = seeded(seed);
  const growth: Growth = { leaves: [], stems: [] };
  for (let i = 0; i < count; i++) {
    // Favor the side facing the viewer.
    const yaw = (i / count) * Math.PI * 1.5 - Math.PI * 0.75 + random(-0.15, 0.15);
    const long = i % 2 ? drop * random(0.55, 1) : drop * random(0.05, 0.4);
    const [sx, sz] = [Math.sin(yaw), Math.cos(yaw)];
    const reach = size * random(0.42, 0.6);
    const curve = new THREE.CatmullRomCurve3([
      vector(0, -0.05, 0),
      vector(sx * reach * 0.6, size * random(0.2, 0.42), sz * reach * 0.6),
      vector(sx * reach, 0, sz * reach),
      vector(sx * reach * 1.1 + random(-0.1, 0.1), -long * 0.5, sz * reach * 1.1),
      vector(sx * reach + random(-0.15, 0.15), -long, sz * reach),
    ]);
    growth.stems.push(new THREE.TubeGeometry(curve, 28, size * 0.012, 5));
    const leaves = Math.round(5 + long / (size * 0.17));
    for (let k = 1; k <= leaves; k++) {
      const at = curve.getPointAt(k / leaves);
      const s = size * random(0.26, 0.38);
      const leaf = leafGeometry(s, s * 0.85, random(1.5, 2.3), random(0.2, 0.7), 0.15);
      leaf.rotateY(yaw + (k % 2 ? 1 : -1) * random(0.3, 1)).translate(at.x, at.y, at.z);
      growth.leaves.push(leaf);
    }
  }
  return growth;
}

/** Arching feathery fronds. */
function growPalm(seed: number, size: number, count: number): Growth {
  const random = seeded(seed);
  return {
    stems: [],
    leaves: Array.from({ length: count }, (_, i) => {
      const t = i / count;
      const length = size * random(0.82, 1.05) * (1 - t * 0.25);
      return leafGeometry(length, size * random(0.27, 0.34), 0.08 + t * 0.45, random(0.9, 1.5), 0.25)
        .rotateY(i * 2.4 + random(-0.2, 0.2));
    }),
  };
}

/** Stiff upright blades. */
function growSnake(seed: number, size: number, count: number): Growth {
  const random = seeded(seed);
  return {
    stems: [],
    leaves: Array.from({ length: count }, (_, i) => {
      const r = size * 0.14 * Math.sqrt(i / count);
      return leafGeometry(size * random(0.6, 1.05), size * random(0.12, 0.16), random(0.02, 0.2), random(-0.1, 0.12), 0.3)
        .rotateY(i * 2.4)
        .translate(Math.sin(i * 2.4) * r, 0, Math.cos(i * 2.4) * r);
    }),
  };
}

const KINDS = {
  monstera: { leaf: "monstera", grow: growMonstera },
  pothos: { leaf: "pothos", grow: growPothos },
  palm: { leaf: "frond", grow: growPalm },
  snake: { leaf: "blade", grow: growSnake },
} as const;

const CLAY = ["#b5583a", "#c98d5e"];
const CLAY_DEPTH = new THREE.Vector2(0.45, 0.45);

/** Tapered pot, open at the top, standing on y = 0. */
function Pot({ r, h, color }: { r: number; h: number; color: string }) {
  const clay = CLAY.includes(color);
  const shell = useMemo(
    () =>
      new THREE.LatheGeometry(
        [[0, 0], [0.74, 0], [0.8, 0.04], [0.985, 0.96], [1, 1], [0.95, 1], [0.92, 0.9]].map(
          ([x, y]) => new THREE.Vector2(x * r, y * h),
        ),
        56,
      ),
    [r, h],
  );
  useEffect(() => () => shell.dispose(), [shell]);
  return (
    <>
      <mesh geometry={shell} castShadow receiveShadow>
        {clay ? (
          <meshStandardMaterial color={color} map={kit.clayMap} normalMap={kit.clayNormal} normalScale={CLAY_DEPTH} roughness={0.95} side={THREE.DoubleSide} />
        ) : (
          <meshPhysicalMaterial color={color} map={kit.glazeMap} roughness={0.35} clearcoat={0.5} clearcoatRoughness={0.25} side={THREE.DoubleSide} />
        )}
      </mesh>
      <mesh position-y={h * 0.9} rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[r * 0.93, 40]} />
        <meshStandardMaterial color="#2b1d14" roughness={1} normalMap={kit.clayNormal} />
      </mesh>
    </>
  );
}

export default function Plant({
  kind,
  seed = 1,
  size,
  count,
  drop = 0,
  pot: [r, h, color],
  children,
  ...props
}: {
  kind: keyof typeof KINDS;
  seed?: number;
  size: number;
  count: number;
  /** How far vines hang below the rim. */
  drop?: number;
  /** Radius, height and color. */
  pot: [number, number, string];
  children?: ReactNode;
  position: [number, number, number];
  "rotation-y"?: number;
}) {
  const { leaf, grow } = KINDS[kind];
  const { foliage, stems } = useMemo(() => {
    const parts = grow(seed, size, count, drop);
    return {
      foliage: mergeGeometries(parts.leaves),
      stems: parts.stems.length ? mergeGeometries(parts.stems) : null,
    };
  }, [grow, seed, size, count, drop]);
  useEffect(
    () => () => {
      foliage.dispose();
      stems?.dispose();
    },
    [foliage, stems],
  );
  return (
    <group {...props}>
      <Pot r={r} h={h} color={color} />
      <group position-y={h * 0.9}>
        <mesh geometry={foliage} material={leafMaterial(leaf)} castShadow receiveShadow />
        {stems && <mesh geometry={stems} material={kit.stem} castShadow />}
      </group>
      {children}
    </group>
  );
}
