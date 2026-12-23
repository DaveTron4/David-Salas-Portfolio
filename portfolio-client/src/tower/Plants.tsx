import { useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { kit } from "./kit";
import { models, sway, type PlantModel } from "./models";
import { soilHeight, type PotStyle } from "./moulds";
import Pot from "./Pots";
import { seeded } from "./random";

/** Material of the vines, cut from a scanned leaf. */
let vineLeaf: THREE.Material | undefined;
const vineMaterial = () =>
  (vineLeaf ??= sway(
    new THREE.MeshStandardMaterial({
      map: kit.leaf,
      color: new THREE.Color(1.35, 1.35, 1.35),
      alphaTest: 0.5,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
      roughness: 0.45,
    }),
  ));

/** A leaf on a curved spine: leaves the base at `lean` from vertical and bends by `curl`. */
function leafGeometry(length: number, width: number, lean: number, curl: number, fold: number) {
  const rows = 6;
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

const vector = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Vines that climb over the rim and hang down, each to its own length. */
function growVine(seed: number, rim: number, count: number, drop: number, leafSize: number) {
  const random = seeded(seed);
  const leaves: THREE.BufferGeometry[] = [];
  const stems: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    // Favor the side facing the viewer.
    const yaw = (i / count) * Math.PI * 1.6 - Math.PI * 0.8 + random(-0.15, 0.15);
    const long = i % 3 === 1 ? drop * random(0.75, 1) : drop * random(0.05, 0.5);
    const [sx, sz] = [Math.sin(yaw), Math.cos(yaw)];
    const reach = rim * random(1.05, 1.3);
    const curve = new THREE.CatmullRomCurve3([
      vector(sx * rim * 0.2, -0.05, sz * rim * 0.2),
      vector(sx * reach * 0.6, rim * random(0.35, 0.8), sz * reach * 0.6),
      vector(sx * reach, rim * 0.1, sz * reach),
      vector(sx * reach * 1.1 + random(-0.1, 0.1), -long * 0.5, sz * reach * 1.1),
      vector(sx * reach + random(-0.15, 0.15), -long, sz * reach),
    ]);
    stems.push(new THREE.TubeGeometry(curve, 28, leafSize * 0.028, 5));
    const length = curve.getLength();
    const n = Math.max(3, Math.round(length / (leafSize * 0.5)));
    for (let k = 1; k <= n; k++) {
      const at = curve.getPointAt(k / n);
      const s = leafSize * random(0.7, 1.1) * (k > n - 2 ? 0.65 : 1);
      const leaf = leafGeometry(s, s * 0.72, random(1.5, 2.3), random(0.2, 0.7), 0.18);
      leaf.rotateY(yaw + (k % 2 ? 1 : -1) * random(0.3, 1.1)).translate(at.x, at.y, at.z);
      leaves.push(leaf);
    }
  }
  return { leaves: mergeGeometries(leaves), stems: mergeGeometries(stems) };
}

export function Vine({ seed = 1, rim, count = 13, drop, leaf = 0.42 }: { seed?: number; rim: number; count?: number; drop: number; leaf?: number }) {
  const { leaves, stems } = useMemo(() => growVine(seed, rim, count, drop, leaf), [seed, rim, count, drop, leaf]);
  useEffect(
    () => () => {
      leaves.dispose();
      stems.dispose();
    },
    [leaves, stems],
  );
  return (
    <>
      <mesh geometry={leaves} material={vineMaterial()} castShadow receiveShadow />
      <mesh geometry={stems} material={kit.stem} castShadow />
    </>
  );
}

/** Scanned plant. At size 1 it is as tall as the real one. */
export function Foliage({ model, size = 1, turn = 0 }: { model: PlantModel; size?: number; turn?: number }) {
  return (
    <group scale={size} rotation-y={turn}>
      {models[model].map(({ name, geometry, material }) => (
        <mesh key={name} geometry={geometry} material={material} castShadow receiveShadow />
      ))}
    </group>
  );
}

type Growth = { model: PlantModel; size: number; turn?: number } | { vine: number; seed?: number; count?: number; leaf?: number };

/** A plant in a pot, standing on y = 0. `r` is the radius of the pot's rim. */
export default function Potted({
  pot,
  r,
  grow,
  children,
  ...props
}: {
  pot: PotStyle;
  r: number;
  grow: Growth;
  children?: ReactNode;
  position: [number, number, number];
  "rotation-y"?: number;
}) {
  return (
    <group {...props}>
      <Pot {...pot} r={r} />
      <group position-y={soilHeight(pot.kind, r)}>
        {"model" in grow ? <Foliage {...grow} /> : <Vine rim={r * 0.8} drop={grow.vine} seed={grow.seed} count={grow.count} leaf={grow.leaf} />}
      </group>
      {children}
    </group>
  );
}
