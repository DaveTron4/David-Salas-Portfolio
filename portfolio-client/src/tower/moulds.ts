import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTexture, noise } from "./art";
import { mergeRods } from "./merge";
import { seeded } from "./random";

/* Pots. Each stands on y = 0 and is made for a rim radius of 1, then scaled. */

type Point = readonly [number, number];
const lathe = (points: readonly Point[], segments = 72) =>
  new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);

/** Pushes every vertex away from the axis by a factor. */
function shape(geometry: THREE.BufferGeometry, factor: (angle: number, y: number, r: number) => number) {
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const k = factor(Math.atan2(z, x), y, Math.hypot(x, z));
    at.setXYZ(i, x * k, y, z * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Follows a curve with a changing thickness, closed at both ends. */
function sweep(points: readonly (readonly [x: number, y: number, r: number])[], widen = 1) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const thick = new THREE.CatmullRomCurve3(points.map(([, , r], i) => new THREE.Vector3(i, r, 0)));
  const [rows, sides] = [90, 32];
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const at = curve.getPoint(i / rows);
    const along = curve.getTangent(i / rows);
    const r = Math.max(0.002, thick.getPoint(i / rows).y);
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      position.push(at.x - along.y * Math.cos(a) * r, at.y + along.x * Math.cos(a) * r, Math.sin(a) * r * widen);
      if (i < rows && k < sides) {
        const [p, q] = [i * (sides + 1) + k, (i + 1) * (sides + 1) + k];
        index.push(p, p + 1, q, q, p + 1, q + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(position.flatMap((_, i) => (i % 3 === 2 ? [] : [position[i]])), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const plain = (geometry: THREE.BufferGeometry) => geometry.toNonIndexed();
const drips = (() => {
  const random = seeded(5);
  return Array.from({ length: 26 }, (_, i) => ({ at: (i / 26) * Math.PI * 2 - Math.PI + random(-0.06, 0.06), to: random(0.25, 1.35), wide: random(0.07, 0.13) }));
})();

interface Mould {
  /** Main body. */
  body: () => THREE.BufferGeometry;
  /** Feet, stands or handles in a second material. */
  extra?: () => THREE.BufferGeometry;
  /** Height and radius of the soil. */
  soil: Point;
  /** Where the soil is, when it isn't in the middle. */
  offset?: number;
}

export const MOULDS = {
  /** Deep vertical ribs on three round feet. */
  ribbed: {
    body: () =>
      shape(lathe([[0, 0.2], [0.55, 0.2], [0.72, 0.3], [0.9, 0.72], [0.98, 1.2], [1, 1.62], [1.06, 1.68], [1.06, 1.78], [0.94, 1.78], [0.9, 1.6], [0.86, 1.4]], 216), (a, y, r) =>
        r > 0.88 && y > 0.6 && y < 1.62 ? 1 + 0.045 * Math.abs(Math.sin(a * 13)) * smoothstep(0.6, 0.8, y) * smoothstep(1.62, 1.54, y) : 1,
      ),
    extra: () => mergeGeometries([0.5, 2.6, 4.7].map((a) => new THREE.SphereGeometry(0.2, 24, 16).translate(Math.cos(a) * 0.55, 0.18, Math.sin(a) * 0.55))),
    soil: [1.6, 0.92],
  },
  /** Straight cylinder held in a thin steel stand. */
  stand: {
    body: () => lathe([[0, 0.8], [0.9, 0.8], [0.97, 0.86], [1, 0.95], [1, 2.35], [0.98, 2.4], [0.9, 2.4], [0.9, 2.2]]),
    extra: () =>
      mergeGeometries([
        new THREE.TorusGeometry(1.05, 0.035, 10, 72).rotateX(Math.PI / 2).translate(0, 1.3, 0),
        mergeRods([0.78, 2.35, 3.92, 5.5].flatMap((a) => [
          { from: [Math.cos(a) * 1.07, 0, Math.sin(a) * 1.07], to: [Math.cos(a) * 1.05, 1.32, Math.sin(a) * 1.05], r: 0.045 },
          { from: [Math.cos(a) * 1.05, 0.74, Math.sin(a) * 1.05], to: [0, 0.74, 0], r: 0.035 },
        ])),
      ].map(plain)),
    soil: [2.22, 0.9],
  },
  /** Bowl on a flared pedestal. */
  goblet: {
    body: () => lathe([[0, 0], [0.62, 0], [0.64, 0.08], [0.5, 0.18], [0.3, 0.4], [0.27, 0.55], [0.4, 0.68], [0.78, 0.86], [0.98, 1.15], [1.02, 1.5], [1, 1.74], [0.94, 1.76], [0.9, 1.5]]),
    soil: [1.56, 0.92],
  },
  /** Round jar with a thick rolled lip. */
  round: {
    body: () => lathe([[0, 0], [0.55, 0], [0.7, 0.06], [1.04, 0.42], [1.16, 0.82], [1.08, 1.22], [0.88, 1.44], [0.88, 1.5], [0.98, 1.56], [0.98, 1.66], [0.88, 1.7], [0.8, 1.6], [0.78, 1.4]]),
    soil: [1.5, 0.82],
  },
  /** Shallow bowl on three stubby legs. */
  bowl: {
    body: () => lathe([[0, 0.42], [0.42, 0.42], [0.78, 0.56], [0.97, 0.86], [1, 1.16], [0.97, 1.2], [0.92, 1.16], [0.88, 1]]),
    extra: () => mergeGeometries([0.4, 2.5, 4.6].map((a) => new THREE.CylinderGeometry(0.13, 0.09, 0.56, 20).translate(Math.cos(a) * 0.55, 0.28, Math.sin(a) * 0.55))),
    soil: [1.06, 0.92],
  },
  /** Fat rings stacked up, wider toward the top. */
  rings: {
    body: () =>
      lathe(
        [[0, 0.02], ...[0.74, 0.84, 0.92, 0.96].flatMap((r, i) =>
          Array.from({ length: 11 }, (_, k): Point => {
            const a = -Math.PI / 2 + (k / 10) * Math.PI;
            return [r - 0.14 + Math.cos(a) * 0.24, 0.24 + i * 0.42 + Math.sin(a) * 0.24];
          }),
        ), [0.76, 1.74], [0.74, 1.5]] as Point[],
      ),
    soil: [1.6, 0.8],
  },
  /** Wax-like drips running down from the rim. */
  drip: {
    body: () =>
      shape(lathe([[0, 0], [0.72, 0], [0.78, 0.05], ...Array.from({ length: 34 }, (_, i): Point => [0.79 + (i / 33) * 0.15, 0.08 + (i / 33) * 1.6]), [0.94, 1.74], [0.86, 1.74], [0.82, 1.5]], 288), (a, y, r) => {
        if (r < 0.78 || y > 1.73) return 1;
        let bump = smoothstep(1.35, 1.6, y) * 0.1;
        for (const { at, to, wide } of drips) {
          const d = Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at)));
          if (d < wide * 1.6 && y > to - 0.12) {
            const across = Math.cos(Math.min(1, d / wide) * (Math.PI / 2));
            // A heavier bead at the end of each run
            bump = Math.max(bump, across * (0.1 + 0.07 * Math.exp(-(((y - to) / 0.1) ** 2))) * smoothstep(to - 0.12, to - 0.02, y));
          }
        }
        return 1 + bump;
      }),
    soil: [1.58, 0.84],
  },
  /** Low block with soft edges. */
  block: {
    body: () => {
      const geometry = lathe([[0, 0], [0.86, 0], [0.95, 0.06], [1, 0.16], [1, 1.02], [0.95, 1.12], [0.86, 1.14], [0.82, 1.08], [0.82, 0.9]], 120);
      // A circle pulled out to a rounded square
      return shape(geometry, (a, _y, r) => (r < 0.1 ? 1 : 1 / (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** 0.2));
    },
    soil: [1, 0.84],
  },
  /** Plain tapered pot, the canvas for a painted pattern. */
  painted: {
    body: () => lathe([[0, 0], [0.7, 0], [0.76, 0.03], [0.985, 1.68], [1, 1.76], [0.94, 1.78], [0.9, 1.6]]),
    soil: [1.6, 0.9],
  },
  /** Long-necked dinosaur with a hole in its back. */
  dino: {
    body: () =>
      mergeGeometries([
        sweep([[-2.5, 0.42, 0.01], [-2.1, 0.4, 0.13], [-1.5, 0.55, 0.32], [-0.7, 0.92, 0.74], [0.1, 1.04, 0.86], [0.78, 1.1, 0.64], [1.22, 1.55, 0.36], [1.42, 2.15, 0.27], [1.62, 2.62, 0.31], [1.98, 2.68, 0.27], [2.24, 2.6, 0.14], [2.3, 2.57, 0.01]], 1.02),
        ...[[-0.62, 0.5], [0.55, 0.5]].flatMap(([x, z]) => [-1, 1].map((side) => sweep([[0, 0, 0.01], [0, 0.03, 0.24], [0, 0.3, 0.25], [0, 0.85, 0.3], [0, 1, 0.01]]).translate(x, 0, z * side))),
        // Collar around the planting hole
        lathe([[0.56, 1.62], [0.66, 1.68], [0.68, 1.96], [0.6, 2], [0.55, 1.94], [0.55, 1.7]]).translate(0, 0, 0),
        // Plates along the tail and neck
        ...[[-1.9, 0.58, 0.16, 0.75], [-1.55, 0.86, 0.22, 0.7], [-1.15, 1.22, 0.28, 0.6], [1.12, 2.02, 0.2, 0.95], [1.2, 2.42, 0.16, 1.2]].map(([x, y, s, tilt]) => new THREE.ConeGeometry(s, s * 2, 20).scale(1, 1, 0.45).rotateZ(tilt).translate(x, y, 0)),
      ].map(plain)),
    extra: () => mergeGeometries([-1, 1].map((side) => new THREE.SphereGeometry(0.06, 16, 12).translate(1.86, 2.78, side * 0.235))),
    soil: [1.88, 0.6],
  },
} satisfies Record<string, Mould>;

export type PotKind = keyof typeof MOULDS;

/* ---------------------------------------------------------------- Painted patterns */

const PATTERNS = {
  checks(g: CanvasRenderingContext2D, w: number, h: number) {
    for (let i = 0; i < 16; i++) for (let k = 0; k < 5; k++) if ((i + k) % 2) g.fillRect((i * w) / 16, h * 0.08 + k * h * 0.168, w / 16, h * 0.168);
  },
  waves(g: CanvasRenderingContext2D, w: number, h: number) {
    g.lineWidth = h * 0.07;
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      for (let x = -10; x <= w + 10; x += 6) g.lineTo(x, h * (0.16 + k * 0.17) + Math.sin((x / w) * Math.PI * 16 + k * 0.9) * h * 0.05);
      g.stroke();
    }
  },
  suns(g: CanvasRenderingContext2D, w: number, h: number) {
    for (let i = 0; i < 6; i++) {
      const [x, y] = [((i + 0.5) * w) / 6, h * 0.5];
      g.beginPath();
      g.arc(x, y, h * 0.15, 0, 7);
      g.fill();
      g.lineWidth = h * 0.045;
      g.lineCap = "round";
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * h * 0.21, y + Math.sin(a) * h * 0.21);
        g.lineTo(x + Math.cos(a) * h * 0.3, y + Math.sin(a) * h * 0.3);
        g.stroke();
      }
    }
  },
  terrazzo(g: CanvasRenderingContext2D, w: number, h: number) {
    const random = seeded(9);
    const chips = ["#d9502f", "#2f6f6a", "#e7a92b", "#28303f", "#c98f86"];
    for (let i = 0; i < 260; i++) {
      g.fillStyle = chips[i % chips.length];
      const [x, y, r] = [random(0, w), random(0, h), random(6, 24)];
      g.beginPath();
      for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos(k * 1.05) * r * random(0.5, 1), y + Math.sin(k * 1.05) * r * random(0.5, 1));
      g.fill();
    }
  },
};
export type Pattern = keyof typeof PATTERNS;

const painted = new Map<string, THREE.Texture>();
export function paintedTexture(pattern: Pattern, color: string, ink: string) {
  const key = pattern + color + ink;
  let texture = painted.get(key);
  if (!texture) {
    texture = canvasTexture(1024, 512, (g, w, h) => {
      g.fillStyle = color;
      g.fillRect(0, 0, w, h);
      g.fillStyle = g.strokeStyle = ink;
      PATTERNS[pattern](g, w, h);
      noise(g, w, h, 120, 60, 0.1);
      noise(g, w, h, 14, 7, 0.12);
    });
    texture.wrapS = THREE.RepeatWrapping;
    painted.set(key, texture);
  }
  return texture;
}

export interface PotStyle {
  kind: PotKind;
  color: string;
  /** Color of the feet, stand or painted pattern. */
  second?: string;
  pattern?: Pattern;
  /** Unglazed clay instead of a shiny glaze. */
  matte?: boolean;
}

const built = new Map<PotKind, { body: THREE.BufferGeometry; extra?: THREE.BufferGeometry }>();
export function mould(kind: PotKind) {
  let made = built.get(kind);
  if (!made) {
    const { body, extra }: Mould = MOULDS[kind];
    built.set(kind, (made = { body: body(), extra: extra?.() }));
  }
  return made;
}

/** Height of the soil in a pot with this rim radius. */
export const soilHeight = (kind: PotKind, r: number) => MOULDS[kind].soil[0] * r;
