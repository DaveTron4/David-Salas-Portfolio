import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { kit } from "./kit";
import { mould, MOULDS, paintedTexture, type PotStyle } from "./moulds";

const CLAY_DEPTH = new THREE.Vector2(0.5, 0.5);

/** Planter with soil in it, standing on y = 0. `r` is the radius of its rim. */
export default function Pot({ kind, color, second = "#141414", pattern, matte = false, r }: PotStyle & { r: number }) {
  const { body, extra } = mould(kind);
  const [soilY, soilR] = MOULDS[kind].soil;
  const map = pattern ? paintedTexture(pattern, color, second) : matte ? kit.clayMap : kit.glazeMap;
  const soil = useMemo(() => new THREE.CircleGeometry(soilR, 40).rotateX(-Math.PI / 2), [soilR]);
  useEffect(() => () => soil.dispose(), [soil]);
  return (
    <group scale={r}>
      <mesh geometry={body} castShadow receiveShadow>
        {matte ? (
          <meshStandardMaterial color={pattern ? "#ffffff" : color} map={map} normalMap={kit.clayNormal} normalScale={CLAY_DEPTH} roughness={0.92} side={THREE.DoubleSide} />
        ) : (
          <meshPhysicalMaterial color={pattern ? "#ffffff" : color} map={map} roughness={0.3} clearcoat={0.7} clearcoatRoughness={0.18} side={THREE.DoubleSide} />
        )}
      </mesh>
      {extra && (
        <mesh geometry={extra} castShadow receiveShadow>
          <meshStandardMaterial color={second} roughness={0.45} />
        </mesh>
      )}
      <mesh geometry={soil} position-y={soilY} receiveShadow>
        <meshStandardMaterial color="#2b1d14" roughness={1} normalMap={kit.clayNormal} />
      </mesh>
    </group>
  );
}
