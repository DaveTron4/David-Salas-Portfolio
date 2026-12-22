import { useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { canvasTexture } from "./art";
import { kit } from "./kit";
import { WALL_Z } from "./layout";
import { mergeBoxes, type Box } from "./merge";
import Part from "./Part";

const DEPTH = 1.25;

/** Walnut board on black steel brackets. Children stand on it: y = 0 is the top, z = 0 its middle. */
export function WallShelf({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const brackets = useMemo(
    () =>
      mergeBoxes(
        [-1, 1].flatMap((side): Box[] => {
          const at = side * (width / 2 - 0.4);
          return [
            { size: [0.09, 0.95, 0.03], at: [at, -0.6, -DEPTH / 2 + 0.015] },
            { size: [0.09, 0.03, DEPTH - 0.1], at: [at, -0.15, -0.04] },
            { size: [0.06, 0.03, 1.12], at: [at, -0.52, -0.2], turn: [-0.72, 0, 0] },
          ];
        }),
      ),
    [width],
  );
  useEffect(() => () => brackets.dispose(), [brackets]);
  return (
    <group position={[x, y, WALL_Z + DEPTH / 2]}>
      <Part size={[width, 0.13, DEPTH]} bevel={0.02} position={[0, -0.065, 0]} material={kit.shelfWood} />
      <mesh geometry={brackets} material={kit.blackSteel} castShadow receiveShadow />
      {children}
    </group>
  );
}

const orbTexture = () =>
  canvasTexture(1024, 512, (g, w, h) => {
    g.fillStyle = "#f08a12";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#c3200f";
    // Four stars on the side facing out
    for (const [x, y] of [[0.215, 0.42], [0.285, 0.42], [0.215, 0.58], [0.285, 0.58]]) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 ? 11 : 28;
        g.lineTo(x * w + Math.cos(a) * r, y * h + Math.sin(a) * r);
      }
      g.fill();
    }
  });

/** Amber glass ball with four stars, on a brass ring. */
export function StarOrb({ position }: { position: [number, number, number] }) {
  const texture = useMemo(orbTexture, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={position}>
      <mesh position-y={0.05} rotation-x={Math.PI / 2} material={kit.brass} castShadow>
        <torusGeometry args={[0.17, 0.035, 12, 40]} />
      </mesh>
      <mesh position-y={0.36} castShadow>
        <sphereGeometry args={[0.32, 48, 32]} />
        <meshPhysicalMaterial map={texture} emissive="#ffffff" emissiveMap={texture} emissiveIntensity={0.12} roughness={0.08} clearcoat={1} clearcoatRoughness={0.03} />
      </mesh>
    </group>
  );
}

const strawTexture = () =>
  canvasTexture(1024, 256, (g, w, h) => {
    g.fillStyle = "#d9b25c";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8)
      for (let x = 0; x < w; x += 16) {
        g.fillStyle = `rgba(${(x / 16 + y / 8) % 2 ? "255,232,160" : "92,58,16"},${0.2 + Math.random() * 0.3})`;
        g.fillRect(x, y, 15, 7);
      }
  });

/** Straw hat with a red band, lying on its brim. */
export function StrawHat({ position, turn = 0 }: { position: [number, number, number]; turn?: number }) {
  const { hat, straw } = useMemo(() => {
    const profile = [[0.02, 0.47], [0.2, 0.455], [0.34, 0.39], [0.41, 0.27], [0.43, 0.1], [0.46, 0.05], [0.62, 0.03], [0.8, 0.05], [0.8, 0.035], [0.6, 0.005], [0.42, 0.02]];
    return {
      hat: new THREE.LatheGeometry(profile.reverse().map(([x, y]) => new THREE.Vector2(x, y)), 72),
      straw: strawTexture(),
    };
  }, []);
  useEffect(
    () => () => {
      hat.dispose();
      straw.dispose();
    },
    [hat, straw],
  );
  return (
    <group position={position} rotation-z={turn}>
      <mesh geometry={hat} castShadow receiveShadow>
        <meshStandardMaterial map={straw} bumpMap={straw} bumpScale={3} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={0.13}>
        <cylinderGeometry args={[0.432, 0.443, 0.13, 72, 1, true]} />
        <meshStandardMaterial color="#b5211a" roughness={0.75} normalMap={kit.leatherNormal} />
      </mesh>
    </group>
  );
}

/** Half-burned candle in a dish. */
export function Candle({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position-y={0.04} material={kit.brass} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.2, 0.07, 40]} />
      </mesh>
      <mesh position-y={0.36} castShadow>
        <cylinderGeometry args={[0.13, 0.145, 0.58, 32]} />
        <meshPhysicalMaterial color="#efe0c2" emissive="#ff9a40" emissiveIntensity={0.16} roughness={0.5} />
      </mesh>
      <mesh position-y={0.79} scale={[1, 2.5, 1]}>
        <sphereGeometry args={[0.042, 16, 16]} />
        <meshBasicMaterial color={[5, 2.8, 0.9]} />
      </mesh>
    </group>
  );
}

const VASE = [[0, 0], [0.24, 0], [0.34, 0.16], [0.38, 0.38], [0.3, 0.64], [0.14, 0.84], [0.11, 1], [0.15, 1.1], [0.12, 1.1], [0.08, 0.98]];

export function Vase({ position, color }: { position: [number, number, number]; color: string }) {
  const geometry = useMemo(() => new THREE.LatheGeometry(VASE.map(([x, y]) => new THREE.Vector2(x, y)), 56), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} position={position} castShadow receiveShadow>
      <meshPhysicalMaterial color={color} map={kit.glazeMap} roughness={0.3} clearcoat={0.7} clearcoatRoughness={0.2} side={THREE.DoubleSide} />
    </mesh>
  );
}
