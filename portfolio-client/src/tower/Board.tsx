import { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import Row from "./Books";
import { corkTexture, PINNED, pinnedTexture, type Pinned } from "./boardArt";
import { kit } from "./kit";
import { BOARD, WALL_Z } from "./layout";
import { mergeBoxes } from "./merge";
import Part from "./Part";
import Plant from "./Plants";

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

/** Walnut sideboard with records in the middle. Its top is at y = 0. */
function Sideboard() {
  const [w, h, back, front] = [8.6, 4.4, -2.3, 0.7];
  const [d, z] = [front - back, (front + back) / 2];
  const { doors, legs } = useMemo(
    () => ({
      doors: mergeBoxes([-1, 1].map((side) => ({ size: [2.55, h - 0.5, 0.1] as [number, number, number], at: [side * 2.82, -h / 2, front - 0.02] as [number, number, number], bevel: 0.02 }))),
      legs: mergeBoxes([-1, 1].flatMap((x) => [-1, 1].map((k) => ({ size: [0.16, 2.7, 0.16] as [number, number, number], at: [x * 3.9, -h - 1.3, z + k * 1.2] as [number, number, number] })))),
    }),
    [h, front, z],
  );
  useEffect(() => () => [doors, legs].forEach((g) => g.dispose()), [doors, legs]);
  return (
    <group position-x={BOARD.x}>
      {[-0.11, -h + 0.11].map((y) => (
        <Part key={y} size={[w, 0.22, d]} bevel={0.03} position={[0, y, z]} material={kit.shelfWood} />
      ))}
      {[-w / 2 + 0.11, -1.5, 1.5, w / 2 - 0.11].map((x) => (
        <Part key={x} size={[0.2, h - 0.3, d - 0.1]} bevel={0.02} position={[x, -h / 2, z]} material={kit.shelfWood} />
      ))}
      <Part size={[w - 0.2, h - 0.2, 0.06]} position={[0, -h / 2, back + 0.05]} material={kit.interior} />
      <mesh geometry={doors} material={kit.playerWood} castShadow receiveShadow />
      <mesh geometry={legs} material={kit.blackSteel} castShadow />
      <Row kind="records" from={-1.35} to={1.35} y={-h + 0.24} z={-0.6} height={3.1} depth={2} thickness={0.06} seed={81} />
      <Plant kind="monstera" seed={82} size={1.9} count={10} pot={[0.5, 0.75, "#b5583a"]} position={[-3.1, 0, -0.9]} />
      <Row from={0.9} to={2.7} y={0} z={-1.2} height={1.5} depth={1.05} thickness={0.22} seed={83} />
      <Plant kind="snake" seed={84} size={3} count={12} pot={[0.42, 0.62, "#e3ddcf"]} position={[3.3, 0, -0.9]} />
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
    <>
    <Sideboard />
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
    </>
  );
}

export default memo(Board);
