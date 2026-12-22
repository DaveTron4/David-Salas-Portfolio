import { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import { canvasTexture } from "./art";
import Computer from "./Computer";
import { Vase } from "./Decor";
import { kit } from "./kit";
import { PleatedLamp } from "./Lamps";
import { DESK_LAMP, DESK_X, FLOOR_Y } from "./layout";
import { mergeBoxes, mergeRods } from "./merge";
import Part from "./Part";
import Phone from "./Phone";
import Plant from "./Plants";

const HALF_W = 4.5;
const [BACK, FRONT] = [-2.25, 1.35];
const DEPTH = FRONT - BACK;
const MIDDLE = (FRONT + BACK) / 2;

/** Walnut top and drawers on black steel legs. The top is at y = 0. */
function Frame() {
  const { legs, pulls } = useMemo(
    () => ({
      legs: mergeRods(
        [-1, 1].flatMap((z) => {
          const at = z < 0 ? BACK + 0.3 : FRONT - 0.3;
          // Hairpin legs under the open side
          return [
            { from: [-HALF_W + 0.3, -0.22, at] as [number, number, number], to: [-HALF_W + 0.55, FLOOR_Y, at] as [number, number, number], r: 0.055 },
            { from: [-HALF_W + 1.15, -0.22, at] as [number, number, number], to: [-HALF_W + 0.65, FLOOR_Y, at] as [number, number, number], r: 0.055 },
          ];
        }),
        16,
      ),
      pulls: mergeBoxes([0, 1, 2].map((i) => ({ size: [0.9, 0.07, 0.1] as [number, number, number], at: [HALF_W - 1.45, -1.2 - i * 2, FRONT - 0.02] as [number, number, number], bevel: 0.02 }))),
    }),
    [],
  );
  useEffect(() => () => [legs, pulls].forEach((g) => g.dispose()), [legs, pulls]);
  return (
    <>
      <Part size={[HALF_W * 2, 0.22, DEPTH]} bevel={0.03} position={[0, -0.11, MIDDLE]} material={kit.shelfWood} />
      <Part size={[2.6, 6.3, DEPTH - 0.35]} bevel={0.02} position={[HALF_W - 1.45, -3.4, MIDDLE - 0.05]} material={kit.playerWood} />
      {[0, 1, 2].map((i) => (
        <Part key={i} size={[2.42, 1.86, 0.08]} bevel={0.02} position={[HALF_W - 1.45, -1.3 - i * 2, FRONT - 0.18]} material={kit.shelfWood} />
      ))}
      <mesh geometry={pulls} material={kit.brass} castShadow />
      <mesh geometry={legs} material={kit.blackSteel} castShadow receiveShadow />
    </>
  );
}

const eightTexture = () =>
  canvasTexture(1024, 512, (g, w, h) => {
    g.fillStyle = "#0b0b0d";
    g.fillRect(0, 0, w, h);
    const [x, y] = [w * 0.25, h * 0.4];
    g.fillStyle = "#f1ece0";
    g.beginPath();
    g.arc(x, y, 62, 0, 7);
    g.fill();
    g.fillStyle = "#0b0b0d";
    g.font = '700 92px "Barlow Condensed"';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("8", x, y + 5);
  });

function EightBall({ position }: { position: [number, number, number] }) {
  const texture = useMemo(eightTexture, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[position[0], position[1] + 0.29, position[2]]} rotation={[-0.1, 0.15, 0.12]} castShadow>
      <sphereGeometry args={[0.29, 48, 32]} />
      <meshPhysicalMaterial map={texture} roughness={0.08} clearcoat={1} clearcoatRoughness={0.03} />
    </mesh>
  );
}

const MUG = [[0, 0.03], [0.26, 0.03], [0.27, 0], [0.3, 0.03], [0.31, 0.68], [0.29, 0.7], [0.27, 0.68], [0.26, 0.1], [0, 0.08]].map(([x, y]) => new THREE.Vector2(x, y));

function Mug({ position }: { position: [number, number, number] }) {
  const glaze = <meshPhysicalMaterial color="#d8a02c" map={kit.glazeMap} roughness={0.3} clearcoat={0.8} clearcoatRoughness={0.15} side={THREE.DoubleSide} />;
  return (
    <group position={position} rotation-y={0.5}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[MUG, 56]} />
        {glaze}
      </mesh>
      <mesh position={[0.32, 0.36, 0]} scale={[0.8, 1.1, 1]} castShadow>
        <torusGeometry args={[0.18, 0.042, 14, 40]} />
        {glaze}
      </mesh>
      <mesh position-y={0.58} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.268, 40]} />
        <meshPhysicalMaterial color="#1c0d06" roughness={0.1} />
      </mesh>
    </group>
  );
}

function Desk({ offHook, onPhone, reducedMotion }: { offHook: boolean; onPhone: () => void; reducedMotion: boolean }) {
  return (
    <group position-x={DESK_X}>
      <Frame />
      <PleatedLamp position={[DESK_LAMP.x - DESK_X, 0, DESK_LAMP.z]} />
      <Mug position={[-2.75, 0, 0.75]} />
      <Computer position={[-0.75, 0, -0.45]} turn={0.13} />
      <Phone position={[2.35, 0, 0.1]} turn={-0.32} offHook={offHook} onPress={onPhone} reducedMotion={reducedMotion} />
      <EightBall position={[0.95, 0, 0.95]} />
      <Vase position={[3.85, 0, -1.25]} color="#3f7f86" />
      <Plant kind="snake" seed={19} size={3.2} count={15} pot={[0.75, 1.3, "#d9d2c3"]} position={[-5.7, FLOOR_Y, -0.6]} />
    </group>
  );
}

export default memo(Desk);
