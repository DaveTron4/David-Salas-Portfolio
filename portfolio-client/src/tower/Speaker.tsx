import * as THREE from "three";
import { kit } from "./kit";
import Part from "./Part";

const CONE = [[0.3, -0.1], [0.62, 0], [0.86, 0.09], [0.9, 0.13], [0.96, 0.15], [1.04, 0.12], [1.1, 0.05]].map(([x, y]) => new THREE.Vector2(x, y));

/** Bookshelf speaker, 2 units tall at scale 1. Stands on y = 0. */
export default function Speaker({ position, turn = 0, scale = 1 }: { position: [number, number, number]; turn?: number; scale?: number }) {
  return (
    <group position={position} rotation-y={turn} scale={scale}>
      <Part size={[1.3, 2, 1.25]} bevel={0.03} position={[0, 1, 0]} material={kit.vinyl} />
      <Part size={[1.2, 1.9, 0.03]} bevel={0.012} position={[0, 1, 0.63]} material={kit.playerWood} />
      {([[0.72, 0.42], [1.5, 0.18]] as const).map(([y, r]) => (
        <group key={y} position={[0, y, 0.645]} rotation-x={Math.PI / 2} scale={r}>
          {/* Cone inside a rubber surround, then the trim ring */}
          <mesh material={kit.cone}>
            <latheGeometry args={[CONE, 64]} />
          </mesh>
          <mesh rotation-x={Math.PI / 2} material={kit.nickel}>
            <torusGeometry args={[1.13, 0.035, 12, 72]} />
          </mesh>
          <mesh position-y={-0.08} scale={[1, 0.5, 1]} material={kit.blackPlastic}>
            <sphereGeometry args={[0.33, 32, 16]} />
          </mesh>
          {[0.4, 1.97, 3.54, 5.11].map((a) => (
            <mesh key={a} position={[Math.cos(a) * 1.26, 0.03, Math.sin(a) * 1.26]} material={kit.nickel}>
              <cylinderGeometry args={[0.05, 0.05, 0.05, 6]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
