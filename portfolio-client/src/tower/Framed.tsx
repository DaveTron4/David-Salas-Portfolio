import { useEffect, useMemo } from "react";
import { kit } from "./kit";
import Part from "./Part";
import { artTexture, type Art } from "./pictures";

const MAT = 0.055;

/** Framed print, hung on whatever is behind it. `height` is that of the print. */
export default function Framed({
  art,
  position,
  height,
  frame = "black",
  turn = 0,
  tilt = 0,
}: {
  art: Art;
  position: [number, number, number];
  height: number;
  frame?: "black" | "wood" | "brass" | string;
  turn?: number;
  /** Radians backward, for a picture leaning on the wall. */
  tilt?: number;
}) {
  const { texture, aspect } = useMemo(() => artTexture(art), [art]);
  useEffect(() => () => texture.dispose(), [texture]);
  const width = height * aspect;
  const border = MAT * height;
  const metal = { black: kit.blackPlastic, wood: kit.playerWood, brass: kit.brass }[frame];
  const outer: [number, number, number] = [width + border * 2 + 0.2, height + border * 2 + 0.2, 0.12];
  return (
    <group position={position} rotation={[-tilt, turn, 0]}>
      <Part size={outer} bevel={0.02} material={metal}>
        {!metal && <meshPhysicalMaterial color={frame} roughness={0.35} clearcoat={0.5} />}
      </Part>
      <mesh position-z={0.0615} receiveShadow>
        <planeGeometry args={[width + border * 2, height + border * 2]} />
        <meshStandardMaterial color="#e9e2d2" roughness={0.9} />
      </mesh>
      <mesh position-z={0.064} receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshPhysicalMaterial map={texture} roughness={0.75} clearcoat={0.3} clearcoatRoughness={0.15} />
      </mesh>
    </group>
  );
}
