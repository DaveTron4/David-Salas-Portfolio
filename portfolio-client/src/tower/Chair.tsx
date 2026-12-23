import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { kit } from "./kit";
import { FLOOR_Y } from "./layout";
import { mergeRods } from "./merge";
import Part from "./Part";

const power = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;

/** Point on the outline of a rounded rectangle. */
const outline = (a: number, w: number, h: number): [number, number] => [power(Math.cos(a), 0.34) * w, power(Math.sin(a), 0.34) * h];

/** Stuffed cushion, curved around whoever sits in it. */
function cushion(w: number, h: number, thick: number, curve: number) {
  const geometry = new THREE.SphereGeometry(1, 96, 48);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    // Pole along z, so the flat faces are the caps of the sphere
    const [x, z, y] = [position.getX(i), position.getY(i), position.getZ(i)];
    const a = Math.atan2(y, x);
    const r = Math.hypot(x, y);
    const [ox, oy] = outline(a, w, h);
    const spread = r ** 0.42;
    const [px, py] = [ox * spread, oy * spread];
    position.setXYZ(i, px, py, power(z, 0.6) * thick + curve * px * px);
    uv.setXY(i, px * 0.35, py * 0.35);
  }
  // The sphere's faces turned inside out when its axes were swapped
  const index = geometry.index!;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    index.setX(i, index.getX(i + 1));
    index.setX(i + 1, a);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function piping(w: number, h: number, curve: number) {
  const points = Array.from({ length: 96 }, (_, i) => {
    const [x, y] = outline((i / 96) * Math.PI * 2, w * 1.005, h * 1.005);
    return new THREE.Vector3(x, y, curve * x * x);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 320, 0.028, 8, true);
}

const DEPTH = new THREE.Vector2(0.28, 0.28);
const Leather = () => (
  <meshPhysicalMaterial color="#b06a34" roughness={0.48} normalMap={kit.leatherNormal} normalScale={DEPTH} clearcoat={0.18} clearcoatRoughness={0.45} />
);

/** Tan leather desk chair, seen from behind. `position` is under its middle, on the floor. */
export default function Chair({ x, z, turn }: { x: number; z: number; turn: number }) {
  const parts = useMemo(
    () => ({
      back: cushion(2, 1.5, 0.3, -0.07),
      edge: piping(2, 1.5, -0.07),
      seat: cushion(2.05, 1.95, 0.36, 0),
      frame: mergeRods(
        [
          // Bar across the back, down to the seat, and the arms
          { from: [-2.15, 3.95, 0.5], to: [2.15, 3.95, 0.5], r: 0.07 },
          ...[-1, 1].flatMap((side) => [
            { from: [side * 2.15, 3.95, 0.5] as [number, number, number], to: [side * 2.4, 5.35, -0.2] as [number, number, number], r: 0.065 },
            { from: [side * 2.4, 5.35, -0.2] as [number, number, number], to: [side * 2.4, 5.35, -2.3] as [number, number, number], r: 0.065 },
            { from: [side * 2.4, 5.35, -2.3] as [number, number, number], to: [side * 1.5, 3.75, -1.6] as [number, number, number], r: 0.065 },
            { from: [side * 0.7, 3.8, -0.2] as [number, number, number], to: [side * 0.75, 5.2, 0.42] as [number, number, number], r: 0.08 },
          ]),
          { from: [0, 0.75, -1.2], to: [0, 3.7, -1.2], r: 0.17 },
          ...[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2 + 0.3;
            return { from: [0, 0.75, -1.2] as [number, number, number], to: [Math.sin(a) * 2.6, 0.45, -1.2 + Math.cos(a) * 2.6] as [number, number, number], r: 0.11 };
          }),
        ],
        20,
      ),
    }),
    [],
  );
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts]);
  return (
    <group position={[x, FLOOR_Y, z]} rotation-y={turn}>
      <group position={[0, 6.05, 0.35]} rotation-x={0.13}>
        <mesh geometry={parts.back} castShadow receiveShadow>
          <Leather />
        </mesh>
        <mesh geometry={parts.edge} castShadow>
          <Leather />
        </mesh>
      </group>
      <mesh geometry={parts.seat} position={[0, 4, -1.4]} rotation-x={Math.PI / 2} castShadow receiveShadow>
        <Leather />
      </mesh>
      <mesh geometry={parts.frame} material={kit.blackSteel} castShadow receiveShadow />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 2.4, 5.46, -1.2]}>
          <Part size={[0.42, 0.1, 2.3]} bevel={0.04} material={kit.playerWood} />
          <Part size={[0.44, 0.14, 1.7]} bevel={0.06} position-y={0.1}>
            <Leather />
          </Part>
        </group>
      ))}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        return (
          <mesh key={i} position={[Math.sin(a) * 2.6, 0.24, -1.2 + Math.cos(a) * 2.6]} rotation-z={Math.PI / 2} material={kit.blackPlastic} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.24, 24]} />
          </mesh>
        );
      })}
    </group>
  );
}
