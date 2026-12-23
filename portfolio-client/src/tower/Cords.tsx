import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { kit } from "./kit";
import { WALL_Z } from "./layout";
import { mergeBoxes, mergeRods } from "./merge";

type Position = [number, number, number];

const CORD = 0.032;

/** Loose cable through the given points. */
export function Cord({ points, color = "#15130f", r = CORD }: { points: Position[]; color?: string; r?: number }) {
  const key = JSON.stringify(points);
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3((JSON.parse(key) as Position[]).map((p) => new THREE.Vector3(...p)), false, "centripetal");
    return new THREE.TubeGeometry(curve, Math.max(24, Math.round(curve.getLength() * 7)), r, 8);
  }, [key, r]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
}

let outlet: { plate: THREE.BufferGeometry; holes: THREE.BufferGeometry; plug: THREE.BufferGeometry } | undefined;
const outletParts = () =>
  (outlet ??= {
    plate: mergeBoxes([
      { size: [0.72, 1.16, 0.05], at: [0, 0, 0.025], bevel: 0.02 },
      ...[0.27, -0.27].map((y) => ({ size: [0.42, 0.38, 0.03] as Position, at: [0, y, 0.055] as Position, bevel: 0.012 })),
    ]),
    holes: mergeBoxes([0.27, -0.27].flatMap((y) => [
      { size: [0.03, 0.12, 0.006], at: [-0.08, y + 0.05, 0.071], bevel: 0.002 },
      { size: [0.03, 0.1, 0.006], at: [0.08, y + 0.05, 0.071], bevel: 0.002 },
      { size: [0.055, 0.055, 0.006], at: [0, y - 0.1, 0.071], bevel: 0.002 },
    ])),
    plug: mergeRods([
      { from: [0, 0, 0.06], to: [0, 0, 0.26], r: 0.13 },
      { from: [0, 0, 0.26], to: [0, -0.1, 0.36], r: 0.055 },
    ], 20),
  });

/** Wall outlet with a plug in one or both sockets. */
export function Outlet({ x, y, plugs = ["#15130f"] }: { x: number; y: number; plugs?: (string | null)[] }) {
  const { plate, holes, plug } = outletParts();
  return (
    <group position={[x, y, WALL_Z]}>
      <mesh geometry={plate} receiveShadow castShadow>
        <meshStandardMaterial color="#e6dfd0" roughness={0.45} />
      </mesh>
      <mesh geometry={holes} material={kit.interior} />
      {plugs.map((color, i) =>
        color ? (
          <mesh key={i} geometry={plug} position-y={i ? -0.27 : 0.27} castShadow>
            <meshStandardMaterial color={color} roughness={0.5} />
          </mesh>
        ) : null,
      )}
    </group>
  );
}
