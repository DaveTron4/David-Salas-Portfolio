import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { kit } from "./kit";
import { WALL_Z } from "./layout";
import Part from "./Part";

const SUN = new THREE.Vector3(-9, 11, 15);

/** Casts shadows without being drawn: narrow screens put the camera behind the window. */
const UNSEEN = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

/** Late sun through a steel-framed window. */
function WindowLight() {
  const frame = useRef<THREE.Group>(null!);
  useLayoutEffect(() => frame.current.lookAt(0, 1.6, 0), []);
  const bars = (count: number, span: number) =>
    Array.from({ length: count }, (_, i) => (i / (count - 1) - 0.5) * span);
  return (
    <>
      <directionalLight
        color="#fff1e0"
        intensity={3.6}
        position={SUN}
        target-position={[0, 1.6, 0]}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-10}
        shadow-camera-near={0.5}
        shadow-camera-far={44}
        shadow-normalBias={0.015}
        shadow-bias={-0.0003}
        shadow-radius={6}
      />
      <group ref={frame} position={SUN.clone().multiplyScalar(0.94)}>
        {bars(5, 9.2).map((x) => (
          <mesh key={`v${x}`} position-x={x} material={UNSEEN} castShadow>
            <boxGeometry args={[0.13, 30, 0.05]} />
          </mesh>
        ))}
        {bars(13, 25.2).map((y) => (
          <mesh key={`h${y}`} position-y={y} material={UNSEEN} castShadow>
            <boxGeometry args={[14, 0.13, 0.05]} />
          </mesh>
        ))}
        {/* Wall on either side of the window */}
        {[-1, 1].map((side) => (
          <mesh key={side} position-x={side * 6.6} material={UNSEEN} castShadow>
            <boxGeometry args={[4, 30, 0.05]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** The one loud color in the room. */
function Cable() {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.95, 0.3, -0.6),
        new THREE.Vector3(-2.2, 0.06, -1.2),
        new THREE.Vector3(-2.9, 0.035, -1.35),
        new THREE.Vector3(-3.35, 0.05, -1.9),
        new THREE.Vector3(-3.2, 0.7, -2.2),
        new THREE.Vector3(-3.02, 1.8, -2.24),
        new THREE.Vector3(-3, 2.62, -2.26),
      ]),
    [],
  );
  return (
    <mesh material={kit.cable} castShadow>
      <tubeGeometry args={[curve, 120, 0.028, 14]} />
    </mesh>
  );
}

export default function Room() {
  return (
    <>
      <WindowLight />
      <mesh position={[0, 2, WALL_Z]} material={kit.concrete} receiveShadow>
        <planeGeometry args={[20, 18]} />
      </mesh>
      {/* The wall carries on behind the lockers */}
      <mesh position={[0, -16, WALL_Z]} material={kit.concrete} receiveShadow>
        <planeGeometry args={[20, 18]} />
      </mesh>

      {/* Conduit and outlet box */}
      <mesh position={[-3, 4, -2.28]} material={kit.blackSteel} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 2.4, 24]} />
      </mesh>
      <Part size={[0.42, 0.56, 0.2]} bevel={0.02} position={[-3, 2.86, -2.29]} material={kit.blackSteel} />
      {[3.35, 4.1].map((y) => (
        <Part key={y} size={[0.26, 0.07, 0.14]} bevel={0.01} position={[-3, y, -2.3]} material={kit.blackSteel} />
      ))}
      {/* It joins a pipe that runs under the name */}
      <mesh position={[0, 5.2, -2.28]} rotation-z={Math.PI / 2} material={kit.blackSteel} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 20, 24]} />
      </mesh>
      <Part size={[0.24, 0.2, 0.18]} bevel={0.03} position={[-3, 5.2, -2.29]} material={kit.blackSteel} />
      {[-6.2, -1.4, 1.8, 5, 8.2].map((x) => (
        <Part key={x} size={[0.07, 0.26, 0.14]} bevel={0.01} position={[x, 5.2, -2.3]} material={kit.blackSteel} />
      ))}
      <Cable />

      {/* Oak shelf on a steel channel */}
      <Part size={[20, 0.15, 3.9]} bevel={0.01} position={[0, -0.075, -0.45]} material={kit.shelfWood} />
      <Part size={[20, 0.03, 0.34]} bevel={0.004} position={[0, -0.165, 1.24]} material={kit.blackSteel} />
      <Part size={[20, 0.26, 0.04]} bevel={0.004} position={[0, -0.29, 1.3]} material={kit.blackSteel} />
      <Part size={[20, 0.03, 0.34]} bevel={0.004} position={[0, -0.42, 1.24]} material={kit.blackSteel} />
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[(i - 6.5) * 1.35, -0.29, 1.335]} rotation-x={Math.PI / 2} material={kit.blackSteel} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.035, 6]} />
        </mesh>
      ))}
    </>
  );
}
