import { useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { bookTexture, codeTexture, siteTexture, waveTexture } from "./art";
import { kit } from "./kit";
import type { PropName } from "./jobs";
import Part from "./Part";

/* One object per locker. Each stands on y = 0 and faces +z. */

function useTexture(create: () => THREE.Texture) {
  // The drawing functions are constants, so one texture per mounted prop is enough.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const texture = useMemo(create, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function Screen({ size, create, ...props }: { size: [number, number]; create: () => THREE.Texture; position: [number, number, number] }) {
  const texture = useTexture(create);
  return (
    <mesh {...props}>
      <planeGeometry args={size} />
      <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={texture} emissiveIntensity={0.9} roughness={0.2} />
    </mesh>
  );
}

const Yellow = () => <meshPhysicalMaterial color="#e3a90c" roughness={0.38} clearcoat={0.5} clearcoatRoughness={0.25} />;

function HardHat() {
  const shell = useMemo(
    () =>
      new THREE.LatheGeometry(
        [
          [0, 0.44], [0.12, 0.432], [0.24, 0.395], [0.33, 0.33], [0.385, 0.23], [0.41, 0.1],
          [0.418, 0.035], [0.47, 0.012], [0.478, 0], [0.465, -0.008], [0.4, 0.012],
        ]
          // Bottom to top, so the surface faces outward.
          .reverse()
          .map(([x, y]) => new THREE.Vector2(x, y)),
        64,
      ),
    [],
  );
  useEffect(() => () => shell.dispose(), [shell]);
  return (
    <group position-y={0.02} rotation={[0.02, -0.45, 0]}>
      <mesh geometry={shell} scale={[1, 1, 1.14]} castShadow receiveShadow>
        <Yellow />
      </mesh>
      {/* Ridges over the crown */}
      {[-0.1, 0, 0.1].map((x) => (
        <group key={x} position={[x, 0.012, 0]} rotation-y={Math.PI / 2} scale={[1.12, 1, 1]}>
          {/* The outer two stop short of the brim, where the shell curves away from them */}
          <mesh rotation-z={x ? 0.75 : 0} castShadow>
            <torusGeometry args={[x ? 0.408 : 0.425, 0.022, 12, 48, x ? Math.PI - 1.5 : Math.PI]} />
            <Yellow />
          </mesh>
        </group>
      ))}
      {/* Visor */}
      <mesh position={[0, 0.012, 0.36]} scale={[1, 0.1, 0.62]} castShadow>
        <sphereGeometry args={[0.36, 40, 20]} />
        <Yellow />
      </mesh>
    </group>
  );
}

function Laptop() {
  return (
    <group rotation-y={0.3}>
      <Part size={[1.02, 0.035, 0.7]} bevel={0.012} position={[0, 0.02, 0.08]} material={kit.faceplate} />
      <Part size={[0.86, 0.006, 0.3]} bevel={0.002} position={[0, 0.039, 0.0]} material={kit.blackPlastic} />
      <Part size={[0.28, 0.004, 0.18]} bevel={0.002} position={[0, 0.039, 0.3]} material={kit.tray} />
      <group position={[0, 0.04, -0.27]} rotation-x={-0.28}>
        <Part size={[1.02, 0.68, 0.026]} bevel={0.01} position={[0, 0.34, 0]} material={kit.faceplate} />
        <Part size={[0.98, 0.64, 0.004]} bevel={0.001} position={[0, 0.345, 0.014]} material={kit.blackPlastic} />
        <Screen size={[0.92, 0.575]} create={codeTexture} position={[0, 0.35, 0.0175]} />
      </group>
    </group>
  );
}

function Phone() {
  return (
    <group rotation-y={-0.25}>
      <Part size={[0.5, 0.05, 0.4]} bevel={0.012} position={[0, 0.025, 0]} material={kit.blackSteel} />
      <group position={[0, 0.045, 0.06]} rotation-x={-0.24}>
        <Part size={[0.46, 0.93, 0.05]} bevel={0.022} position={[0, 0.465, 0]} material={kit.blackPlastic} />
        <Screen size={[0.415, 0.83]} create={waveTexture} position={[0, 0.465, 0.0262]} />
      </group>
      {/* Measurement microphone */}
      <group position={[0.55, 0, 0.05]}>
        <mesh position-y={0.02} material={kit.blackSteel} castShadow>
          <cylinderGeometry args={[0.15, 0.16, 0.04, 40]} />
        </mesh>
        <mesh position-y={0.34} material={kit.chrome} castShadow>
          <cylinderGeometry args={[0.012, 0.012, 0.62, 16]} />
        </mesh>
        <mesh position={[0, 0.68, 0.06]} rotation-x={Math.PI / 2 - 0.2} material={kit.chrome} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 0.42, 24]} />
        </mesh>
      </group>
    </group>
  );
}

const BOOKS = [
  { title: "DATA STRUCTURES", colors: ["#23262a", "#e6e4de"], size: [1.12, 0.17, 0.78], turn: 0.05 },
  { title: "ALGORITHMS", colors: ["#8a1626", "#f3ebe6"], size: [1.04, 0.2, 0.74], turn: -0.07 },
  { title: "C++", colors: ["#d5d2ca", "#1a1b1d"], size: [0.98, 0.13, 0.7], turn: 0.09 },
  { title: "JAVA", colors: ["#4b545c", "#f1f1ee"], size: [0.92, 0.15, 0.66], turn: -0.03 },
] as const;

/** Closed book lying flat, spine to the front. */
export function Book({
  title,
  colors: [cover, ink],
  size: [w, h, d],
}: {
  title: string;
  colors: readonly [string, string];
  size: readonly [number, number, number];
}) {
  const spine = useTexture(() => bookTexture(title, cover, ink));
  return (
    <>
      {[-1, 1].map((side) => (
        <Part key={side} size={[w, 0.014, d]} bevel={0.003} position={[0, side * (h / 2 - 0.007), 0]}>
          <meshStandardMaterial color={cover} roughness={0.65} />
        </Part>
      ))}
      <Part size={[w - 0.04, h - 0.028, d - 0.04]} bevel={0.002} position={[0, 0, -0.01]}>
        <meshStandardMaterial color="#d9d2c2" roughness={0.95} />
      </Part>
      <mesh position-z={d / 2 + 0.001} castShadow>
        <boxGeometry args={[w, h, 0.012]} />
        <meshStandardMaterial map={spine} roughness={0.6} />
      </mesh>
    </>
  );
}

function Books() {
  return BOOKS.map((book, i) => {
    const below = BOOKS.slice(0, i).reduce((sum, { size }) => sum + size[1], 0);
    return (
      <group key={book.title} position-y={below + book.size[1] / 2} rotation-y={book.turn}>
        <Book {...book} />
      </group>
    );
  });
}

function Board() {
  const pcb = <meshStandardMaterial color="#0c5f6b" roughness={0.45} metalness={0.1} />;
  const wire = useMemo(
    () =>
      ["#d8480f", "#1b1c1e", "#d9d6cf"].map((color, i) => ({
        color,
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.1 + i * 0.09, 0.25, 0.08),
          new THREE.Vector3(0.02 + i * 0.1, 0.42 + i * 0.05, 0.26),
          new THREE.Vector3(0.36 + i * 0.05, 0.3 - i * 0.05, 0.36),
          new THREE.Vector3(0.5 + i * 0.05, 0.02, 0.34),
        ]),
      })),
    [],
  );
  return (
    <group position-y={0.02}>
      <group position={[-0.05, 0, -0.1]} rotation-x={-0.35}>
        {/* Standing against a small easel, so the parts face the viewer */}
        <Part size={[1.12, 0.82, 0.024]} bevel={0.005} position={[0, 0.42, 0]}>{pcb}</Part>
        <Part size={[0.2, 0.18, 0.15]} bevel={0.006} position={[-0.5, 0.62, 0.08]} material={kit.chrome} />
        <Part size={[0.2, 0.14, 0.13]} bevel={0.008} position={[-0.48, 0.18, 0.07]} material={kit.blackPlastic} />
        <Part size={[0.72, 0.055, 0.12]} bevel={0.004} position={[0.12, 0.78, 0.07]} material={kit.blackPlastic} />
        <Part size={[0.62, 0.055, 0.12]} bevel={0.004} position={[0.17, 0.07, 0.07]} material={kit.blackPlastic} />
        <Part size={[0.58, 0.13, 0.05]} bevel={0.006} position={[0.18, 0.28, 0.035]} material={kit.blackPlastic} />
        {Array.from({ length: 14 }, (_, i) =>
          [-1, 1].map((side) => (
            <Part key={`${i}${side}`} size={[0.014, 0.03, 0.02]} bevel={0.002} position={[-0.085 + i * 0.041, 0.28 + side * 0.078, 0.022]} material={kit.chrome} castShadow={false} />
          )),
        )}
        <Part size={[0.13, 0.13, 0.03]} bevel={0.004} position={[-0.14, 0.52, 0.026]} material={kit.blackPlastic} />
        {[0.06, 0.18].map((x) => (
          <mesh key={x} position={[x, 0.54, 0.06]} rotation-x={Math.PI / 2} material={kit.chrome} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.1, 28]} />
          </mesh>
        ))}
        <mesh position={[0.4, 0.55, 0.018]}>
          <boxGeometry args={[0.03, 0.018, 0.012]} />
          <meshStandardMaterial color="#2a5f2a" emissive="#5dff6a" emissiveIntensity={2.2} />
        </mesh>
      </group>
      {wire.map(({ color, curve }) => (
        <mesh key={color} castShadow>
          <tubeGeometry args={[curve, 40, 0.012, 10]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

function Headset() {
  const boom = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.4, 0.26, 0.08),
        new THREE.Vector3(-0.38, 0.14, 0.3),
        new THREE.Vector3(-0.18, 0.1, 0.46),
      ]),
    [],
  );
  return (
    <group rotation-y={0.4}>
      <mesh position-y={0.42} scale={[1, 1.12, 1]} material={kit.blackPlastic} castShadow>
        <torusGeometry args={[0.4, 0.03, 16, 60, Math.PI]} />
      </mesh>
      <mesh position-y={0.45} scale={[1, 1.12, 2.2]} material={kit.casingDark} castShadow>
        <torusGeometry args={[0.385, 0.026, 12, 48, Math.PI * 0.6]} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.4, 0.26, 0]} rotation-z={Math.PI / 2}>
          <mesh material={kit.casingDark} castShadow>
            <cylinderGeometry args={[0.2, 0.21, 0.08, 48]} />
          </mesh>
          <mesh position-y={side * 0.07} material={kit.blackPlastic} castShadow>
            <torusGeometry args={[0.15, 0.055, 16, 48]} />
          </mesh>
          <mesh position-y={-side * 0.045} material={kit.chrome}>
            <cylinderGeometry args={[0.1, 0.1, 0.012, 40]} />
          </mesh>
        </group>
      ))}
      <mesh material={kit.blackPlastic} castShadow>
        <tubeGeometry args={[boom, 40, 0.013, 10]} />
      </mesh>
      <mesh position={[-0.16, 0.1, 0.47]} material={kit.blackPlastic} castShadow>
        <capsuleGeometry args={[0.035, 0.06, 8, 20]} />
      </mesh>
    </group>
  );
}

function Monitor() {
  const beige = <meshStandardMaterial color="#cfcabc" roughness={0.6} />;
  return (
    <group rotation-y={-0.28}>
      <Part size={[0.62, 0.05, 0.56]} bevel={0.02} position={[0, 0.025, -0.02]}>{beige}</Part>
      <Part size={[0.3, 0.08, 0.3]} bevel={0.02} position={[0, 0.08, -0.05]}>{beige}</Part>
      <Part size={[1.06, 0.88, 0.2]} bevel={0.03} position={[0, 0.55, 0.12]}>{beige}</Part>
      <Part size={[0.86, 0.72, 0.46]} bevel={0.06} position={[0, 0.55, -0.18]}>{beige}</Part>
      <Part size={[0.9, 0.69, 0.02]} bevel={0.01} position={[0, 0.59, 0.216]} material={kit.blackPlastic} />
      <Screen size={[0.82, 0.615]} create={siteTexture} position={[0, 0.59, 0.2275]} />
      <Part size={[0.06, 0.03, 0.02]} bevel={0.006} position={[0.42, 0.17, 0.222]} material={kit.casingDark} />
    </group>
  );
}

function GradCap() {
  const cloth = <meshStandardMaterial color="#16181d" roughness={0.9} />;
  const gold = <meshStandardMaterial color="#c79a35" roughness={0.6} />;
  const cord = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.395, 0),
        new THREE.Vector3(0.3, 0.4, 0.2),
        new THREE.Vector3(0.52, 0.385, 0.33),
        new THREE.Vector3(0.545, 0.2, 0.345),
      ]),
    [],
  );
  return (
    <group rotation={[0.12, 0.5, 0]} position={[-0.05, 0.03, 0]}>
      <mesh position-y={0.17} castShadow>
        <cylinderGeometry args={[0.36, 0.38, 0.32, 56]} />
        {cloth}
      </mesh>
      <group position-y={0.36} rotation-y={Math.PI / 4}>
        <Part size={[0.98, 0.028, 0.98]} bevel={0.006}>{cloth}</Part>
      </group>
      <mesh position-y={0.385} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.024, 24]} />
        {gold}
      </mesh>
      <mesh castShadow>
        <tubeGeometry args={[cord, 40, 0.01, 8]} />
        {gold}
      </mesh>
      <mesh position={[0.546, 0.12, 0.346]} castShadow>
        <cylinderGeometry args={[0.022, 0.04, 0.2, 20]} />
        {gold}
      </mesh>
    </group>
  );
}

const PROPS: Record<PropName, () => ReactNode> = {
  hardhat: HardHat,
  laptop: Laptop,
  phone: Phone,
  books: Books,
  board: Board,
  headset: Headset,
  monitor: Monitor,
  cap: GradCap,
};

export default function Prop({ name }: { name: PropName }) {
  const Item = PROPS[name];
  return <Item />;
}
