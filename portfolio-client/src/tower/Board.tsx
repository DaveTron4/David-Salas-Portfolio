import { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import { corkTexture, PINNED, pinnedTexture, type Pinned } from "./boardArt";
import { kit } from "./kit";
import { BOARD, WALL_Z } from "./layout";
import { mergeBoxes } from "./merge";
import Part from "./Part";

const RAIL = 0.17;

function Sheet({ item, layer }: { item: Pinned; layer: number }) {
  const texture = useMemo(() => pinnedTexture(item), [item]);
  useEffect(() => () => texture.dispose(), [texture]);
  const { at, size, turn, pinColor, pin = [0, size[1] / 2 - 0.07] } = item;
  return (
    <group position={[at[0], at[1], 0.03 + layer * 0.006]} rotation-z={turn}>
      {/* Held at the top, so the bottom stands off the cork a little */}
      <group position-z={size[1] * 0.0125} rotation-x={-0.025}>
        <mesh castShadow receiveShadow>
          <planeGeometry args={size} />
          <meshStandardMaterial map={texture} alphaTest={0.5} roughness={0.75} side={THREE.DoubleSide} />
        </mesh>
        {item.id === "portrait" && (
          <mesh position={[0, 0.13, 0.004]} receiveShadow>
            <planeGeometry args={[1.66, 1.66]} />
            <meshPhysicalMaterial map={kit.portrait} roughness={0.5} clearcoat={0.4} clearcoatRoughness={0.2} />
          </mesh>
        )}
      </group>
      <group position={[pin[0], pin[1], 0]} rotation={[1.5, 0, 0.1]}>
        <mesh position-y={0.09} castShadow>
          <cylinderGeometry args={[0.035, 0.05, 0.13, 20]} />
          <meshPhysicalMaterial color={pinColor} roughness={0.3} clearcoat={0.6} />
        </mesh>
        <mesh position-y={0.17} castShadow>
          <cylinderGeometry args={[0.068, 0.06, 0.035, 24]} />
          <meshPhysicalMaterial color={pinColor} roughness={0.3} clearcoat={0.6} />
        </mesh>
      </group>
    </group>
  );
}

/** Corkboard about David, under two spotlights on a rail. */
function Board() {
  const { w, h } = BOARD;
  const cork = useMemo(corkTexture, []);
  const frame = useMemo(
    () =>
      mergeBoxes([
        ...[-1, 1].map((side) => ({ size: [w + RAIL * 2, RAIL, 0.16] as [number, number, number], at: [0, side * (h / 2 + RAIL / 2), 0] as [number, number, number], bevel: 0.02 })),
        ...[-1, 1].map((side) => ({ size: [RAIL, h, 0.16] as [number, number, number], at: [side * (w / 2 + RAIL / 2), 0, 0] as [number, number, number], bevel: 0.02 })),
      ]),
    [w, h],
  );
  useEffect(
    () => () => {
      cork.dispose();
      frame.dispose();
    },
    [cork, frame],
  );
  return (
    <group position={[BOARD.x, BOARD.y, WALL_Z + 0.08]}>
      <mesh geometry={frame} material={kit.shelfWood} castShadow receiveShadow />
      <Part size={[w, h, 0.05]} bevel={0.002} position-z={-0.02} material={kit.blackPlastic} />
      <mesh position-z={0.008} receiveShadow>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={cork} bumpMap={cork} bumpScale={2.5} roughness={0.95} />
      </mesh>
      {PINNED.map((item, i) => (
        <Sheet key={item.id} item={item} layer={i} />
      ))}
    </group>
  );
}

export default memo(Board);
