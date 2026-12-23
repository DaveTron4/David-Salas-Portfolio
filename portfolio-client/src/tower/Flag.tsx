import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { canvasTexture, noise } from "./art";
import { kit } from "./kit";
import { poly } from "./likes";

const [W, H] = [2.34, 1.56];

/** Flag of Venezuela: three equal stripes and eight stars in an arch. */
const flagTexture = () =>
  canvasTexture(1152, 768, (g, w, h) => {
    ["#ffcc00", "#00247d", "#cf142b"].forEach((color, i) => {
      g.fillStyle = color;
      g.fillRect(0, (i * h) / 3, w, h / 3 + 1);
    });
    const [reach, r] = [h * 0.262, h * 0.037];
    for (let i = 0; i < 8; i++) {
      const a = ((i * 20 - 70) * Math.PI) / 180;
      const [x, y] = [w / 2 + Math.sin(a) * reach, h * 0.655 - Math.cos(a) * reach];
      // Each star leans with the arch
      poly(
        g,
        "#ffffff",
        Array.from({ length: 10 }, (_, k): [number, number] => {
          const [b, s] = [a + (k * Math.PI) / 5, k % 2 ? r * 0.382 : r];
          return [x + Math.sin(b) * s, y - Math.cos(b) * s];
        }),
      );
    }
    // Weave and hems
    noise(g, w, h, w / 3, h / 3, 0.16);
    g.strokeStyle = "rgba(0,0,0,.2)";
    g.lineWidth = 3;
    g.strokeRect(12, 12, w - 24, h - 24);
  });

/** Cloth flag pinned to the wall by its top corners. */
export default function Flag({ position }: { position: [number, number, number] }) {
  const { cloth, texture } = useMemo(() => {
    const cloth = new THREE.PlaneGeometry(W, H, 60, 36);
    const at = cloth.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [u, v] = [at.getX(i) / W + 0.5, 0.5 - at.getY(i) / H];
      // Sags between the pins and falls in soft folds, deeper toward the bottom
      const sag = Math.sin(u * Math.PI);
      at.setY(i, at.getY(i) - sag * 0.07 * (1 - v * 0.6));
      at.setZ(i, 0.06 + Math.sin(u * 17 + v * 1.2) * 0.028 * (0.35 + v * 0.65) + Math.sin(u * 7.5 + 1) * 0.022 * v);
    }
    cloth.computeVertexNormals();
    return { cloth, texture: flagTexture() };
  }, []);
  useEffect(
    () => () => {
      cloth.dispose();
      texture.dispose();
    },
    [cloth, texture],
  );
  return (
    <group position={position} rotation-z={-0.012}>
      <mesh geometry={cloth} castShadow receiveShadow>
        <meshStandardMaterial map={texture} emissive="#ffffff" emissiveMap={texture} emissiveIntensity={0.12} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (W / 2 - 0.07), H / 2 - 0.07, 0.1]} rotation-x={Math.PI / 2} material={kit.brass} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.05, 24]} />
        </mesh>
      ))}
    </group>
  );
}
