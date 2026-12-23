import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTexture } from "./art";
import { kit } from "./kit";

/* The lamp David picked: Totoro under a lit umbrella, with the little blue one beside. */

type Position = [number, number, number];

/** Height and half width of the body. It is a little flatter front to back. */
const [TALL, WIDE, FLAT] = [1.5, 0.62, 0.84];
/** Outline from the feet to the crown, as [height, radius]. */
const OUTLINE = [[0, 0], [0.01, 0.4], [0.05, 0.5], [0.2, 0.59], [0.42, 0.62], [0.7, 0.58], [0.95, 0.5], [1.15, 0.43], [1.3, 0.36], [1.42, 0.24], [1.49, 0.1], [TALL, 0]];

const profile = () => {
  const smooth = new THREE.CatmullRomCurve3(OUTLINE.map(([y, r]) => new THREE.Vector3(r, y, 0)), false, "centripetal");
  return smooth.getPoints(44).map(({ x, y }) => new THREE.Vector2(Math.max(0, x), y));
};

/** Ball stretched and turned into place. */
const blob = (at: Position, size: Position, turn: Position = [0, 0, 0]) =>
  new THREE.SphereGeometry(1, 22, 16).applyMatrix4(
    new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)),
  );

/** Everything of one figure but its color, made once for both. */
function figure() {
  const line = profile();
  const front = new THREE.LatheGeometry(line, 48, -Math.PI / 2, Math.PI).scale(1, 1, FLAT);
  // Its picture is projected straight on
  const { position, uv } = front.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / (WIDE * 2) + 0.5, position.getY(i) / TALL);
  const ear = new THREE.LatheGeometry([[0, 0], [0.035, 0.02], [0.05, 0.1], [0.085, 0.16], [0.09, 0.24], [0.06, 0.36], [0.02, 0.45], [0, 0.46]].map(([r, y]) => new THREE.Vector2(r, y)), 20);
  return {
    front,
    back: new THREE.LatheGeometry(line, 40, Math.PI / 2, Math.PI).scale(1, 1, FLAT),
    ears: mergeGeometries([-1, 1].map((s) => ear.clone().scale(1, 1, 0.8).rotateZ(-s * 0.12).translate(s * 0.2, TALL - 0.09, 0))),
    // The lamp's arms rest at its sides; the small one waves
    resting: mergeGeometries([-1, 1].map((s) => blob([s * 0.55, 0.76, 0.12], [0.13, 0.33, 0.15], [-0.25, 0, s * 0.3]))),
    waving: mergeGeometries([-1, 1].map((s) => blob([s * 0.66, 0.92, 0.08], [0.1, 0.24, 0.1], [0, 0, -s * 0.85]))),
    feet: mergeGeometries([-1, 1].flatMap((s) => [-1, 0, 1].map((k) => blob([s * 0.27 + k * 0.07, 0.045, 0.45 - Math.abs(k) * 0.02], [0.045, 0.045, 0.07])))),
    eyes: mergeGeometries([-1, 1].map((s) => blob([s * 0.235, 1.262, 0.235], [0.066, 0.066, 0.034], [-0.5, s * 0.75, 0]))),
    pupils: mergeGeometries([-1, 1].map((s) => blob([s * 0.236, 1.268, 0.265], [0.027, 0.027, 0.014], [-0.5, s * 0.6, 0]))),
  };
}
let shared: ReturnType<typeof figure> | undefined;

/** Belly, nose and whiskers. */
const faceTexture = (fur: string, marks: number[]) =>
  canvasTexture(620, 750, (g, w, h) => {
    const s = h / TALL;
    const at = (x: number, y: number): [number, number] => [w / 2 + x * s, h - y * s];
    g.fillStyle = fur;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#e9d6ab";
    g.beginPath();
    g.ellipse(...at(0, 0.54), 0.43 * s, 0.49 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(40,30,20,.35)";
    g.lineWidth = 3;
    g.stroke();
    // Marks on the belly, row by row
    g.fillStyle = "#5a5348";
    marks.forEach((count, row) => {
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * 0.225;
        const y = 0.86 - row * 0.155 - Math.abs(i - (count - 1) / 2) * 0.03;
        g.beginPath();
        for (const [dx, dy] of [[-0.075, -0.03], [0, 0.035], [0.075, -0.03], [0, -0.008]]) g.lineTo(...at(x + dx, y + dy));
        g.fill();
      }
    });
    g.fillStyle = "#1c1814";
    g.beginPath();
    g.ellipse(...at(0, 1.265), 0.06 * s, 0.03 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#2a241d";
    g.lineWidth = 4;
    g.lineCap = "round";
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(...at(side * 0.27, 1.15 - i * 0.045));
        g.lineTo(...at(side * 0.385, 1.165 - i * 0.055));
        g.stroke();
      }
  });

function Figure({ fur, marks, waving = false, ...props }: { fur: string; marks: number[]; waving?: boolean; position?: Position; "rotation-y"?: number; scale?: number }) {
  const parts = (shared ??= figure());
  const key = marks.join();
  const { painted, plain } = useMemo(() => {
    const gloss = { roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.22 };
    return {
      painted: new THREE.MeshPhysicalMaterial({ map: faceTexture(fur, key.split(",").map(Number)), ...gloss }),
      plain: new THREE.MeshPhysicalMaterial({ color: fur, ...gloss }),
    };
  }, [fur, key]);
  useEffect(
    () => () => {
      painted.map?.dispose();
      painted.dispose();
      plain.dispose();
    },
    [painted, plain],
  );
  return (
    <group {...props}>
      <mesh geometry={parts.front} material={painted} castShadow receiveShadow />
      {[parts.back, parts.ears, waving ? parts.waving : parts.resting, parts.feet].map((geometry, i) => (
        <mesh key={i} geometry={geometry} material={plain} castShadow receiveShadow />
      ))}
      <mesh geometry={parts.eyes}>
        <meshStandardMaterial color="#f7f3e8" roughness={0.3} />
      </mesh>
      <mesh geometry={parts.pupils} material={kit.blackPlastic} />
    </group>
  );
}

const PANELS = 8;
const [BRIM, CROWN] = [0.98, 0.46];

/** Cloth stretched over eight ribs, sagging and curving up between them. y = 0 is the tips of the ribs. */
function canopy(brim: number, crown: number) {
  const [around, down] = [PANELS * 10, 14];
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= down; j++)
    for (let i = 0; i <= around; i++) {
      const t = j / down;
      const a = (i / around) * Math.PI * 2;
      const sag = Math.abs(Math.sin((a * PANELS) / 2));
      const r = brim * Math.sin(t * 1.35) / Math.sin(1.35) * (1 - 0.07 * sag * t);
      const y = crown * (Math.cos(t * 1.35) - Math.cos(1.35)) / (1 - Math.cos(1.35)) + 0.1 * sag * t ** 3 - 0.02 * sag * Math.sin(t * Math.PI);
      position.push(Math.cos(a) * r, y, Math.sin(a) * r);
      uv.push(i / around, 1 - t);
      if (j < down && i < around) {
        const p = j * (around + 1) + i;
        index.push(p, p + 1, p + around + 1, p + 1, p + around + 2, p + around + 1);
      }
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Foot of the umbrella's pole, in his hand, and the height of its brim. */
const POLE = { x: 0.47, y: 0.8, z: 0.3 };
const BRIM_Y = 1.98;

/** Stands on y = 0, about 25 cm tall. The light under the umbrella is real. */
export default function TotoroLamp({ position, turn = 0 }: { position: Position; turn?: number }) {
  const { cloth, lining, neck, ribs } = useMemo(() => {
    // Rings of the flexible neck
    const height = BRIM_Y - POLE.y + 0.3;
    const rings = 34;
    const line = Array.from({ length: rings * 2 + 1 }, (_, i) => new THREE.Vector2(i % 2 ? 0.034 : 0.024, (i / (rings * 2)) * height));
    return {
      cloth: canopy(BRIM, CROWN),
      lining: canopy(BRIM * 0.985, CROWN - 0.025),
      neck: new THREE.LatheGeometry(line, 14),
      ribs: mergeGeometries([
        new THREE.SphereGeometry(0.045, 14, 10).scale(1, 1.2, 1).translate(0, CROWN + 0.03, 0),
        ...Array.from({ length: PANELS }, (_, i) => {
          const a = (i / PANELS) * Math.PI * 2;
          return new THREE.SphereGeometry(0.02, 8, 6).translate(Math.cos(a) * BRIM, 0, Math.sin(a) * BRIM);
        }),
      ]),
    };
  }, []);
  useEffect(() => () => [cloth, lining, neck, ribs].forEach((g) => g.dispose()), [cloth, lining, neck, ribs]);
  return (
    <group position={position} rotation-y={turn}>
      <Figure fur="#8a8276" marks={[2, 3]} />
      {/* The paw around the pole */}
      <mesh position={[POLE.x, POLE.y + 0.08, POLE.z]} castShadow>
        <sphereGeometry args={[0.085, 20, 14]} />
        <meshPhysicalMaterial color="#8a8276" roughness={0.38} clearcoat={0.7} clearcoatRoughness={0.22} />
      </mesh>
      <mesh geometry={neck} position={[POLE.x, POLE.y, POLE.z]} material={kit.nickel} castShadow />
      <group position={[POLE.x - 0.17, BRIM_Y, POLE.z - 0.12]} rotation={[0, 0.2, 0.05]}>
        <mesh geometry={cloth} castShadow>
          <meshPhysicalMaterial color="#6b3f1f" roughness={0.42} clearcoat={0.45} clearcoatRoughness={0.3} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={lining}>
          <meshBasicMaterial color={[1.25, 0.76, 0.34]} side={THREE.BackSide} />
        </mesh>
        <mesh geometry={ribs} material={kit.bronze} />
        <mesh position={[0.1, 0.16, 0.08]}>
          <sphereGeometry args={[0.13, 20, 16]} />
          <meshBasicMaterial color={[4.2, 2.9, 1.4]} />
        </mesh>
        <pointLight color="#ffbf73" position-y={-0.12} intensity={5.5} distance={8} decay={1.7} />
      </group>
      <Figure fur="#27405f" marks={[3]} waving position={[0.98, 0, 0.42]} rotation-y={-0.25} scale={0.42} />
    </group>
  );
}
