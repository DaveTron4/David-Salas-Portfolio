import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { canvasTexture } from "./art";
import { kit } from "./kit";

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
