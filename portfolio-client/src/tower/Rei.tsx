import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { inflate } from "./inflate";
import { photoImage, REI } from "./pictures";

/** Rei plush, sewn from David's picture of it. Stands on y = 0. */
export default function Rei({ position, height, turn = 0, tilt = 0 }: { position: [number, number, number]; height: number; turn?: number; /** Radians it leans back. */ tilt?: number }) {
  const parts = useMemo(() => {
    const image = photoImage(REI);
    if (!image) return null;
    const texture = new THREE.Texture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return { geometry: inflate(image, height, 0.85), texture };
  }, [height]);
  useEffect(
    () => () => {
      parts?.geometry.dispose();
      parts?.texture.dispose();
    },
    [parts],
  );
  if (!parts) return null;
  return (
    <mesh geometry={parts.geometry} position={position} rotation={[-tilt, turn, 0]} castShadow receiveShadow>
      <meshPhysicalMaterial map={parts.texture} roughness={0.95} sheen={0.4} sheenRoughness={0.6} sheenColor="#fff4dd" />
    </mesh>
  );
}
