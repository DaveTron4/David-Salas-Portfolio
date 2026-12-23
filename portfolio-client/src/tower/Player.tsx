import { useEffect, useMemo } from "react";
import { cds } from "./cds";
import { displayTexture, printTexture } from "./art";
import { kit } from "./kit";
import { DISC_WELL, PLAYER_POS, PLAYER_YAW } from "./layout";
import Part, { Pressable } from "./Part";

const W = 1.36;
const H = 2.42;
const PANEL_H = 0.6;
const PANEL_Z = 0.37;
const HUB_Y = DISC_WELL.y;

const PLAY = { x: -0.5, y: 0.06, r: 0.074 };
const EJECT = { x: 0.52, y: 0.06, r: 0.054 };
const TRANSPORT = [
  { text: "PREV", x: -0.21, action: "previous" },
  { text: "STOP", x: -0.07, action: "stop" },
  { text: "PAUSE", x: 0.07, action: "pause" },
  { text: "NEXT", x: 0.21, action: "next" },
] as const;
const TRANSPORT_Y = -0.1;

function Knob({ r, lit }: { r: number; lit?: boolean }) {
  return (
    <>
      <mesh rotation-x={Math.PI / 2} position-z={0.004} material={kit.interior}>
        <cylinderGeometry args={[r * 1.34, r * 1.34, 0.01, 48]} />
      </mesh>
      {lit !== undefined && (
        <mesh position-z={0.01}>
          <torusGeometry args={[r * 1.16, r * 0.12, 16, 64]} />
          <meshStandardMaterial
            color="#0b2a4a"
            emissive="#1f8dff"
            emissiveIntensity={lit ? 3.2 : 0.35}
            roughness={0.3}
          />
        </mesh>
      )}
      <mesh rotation-x={Math.PI / 2} position-z={0.022} material={kit.chrome} castShadow>
        <cylinderGeometry args={[r * 0.94, r, 0.044, 48]} />
      </mesh>
    </>
  );
}

export interface PlayerControls {
  play: () => void;
  eject: () => void;
  previous: () => void;
  stop: () => void;
  pause: () => void;
  next: () => void;
}

export default function Player({
  loaded,
  controls,
  readout,
}: {
  loaded: number | null;
  controls: PlayerControls;
  readout: string;
}) {
  const cd = loaded === null ? null : cds[loaded];
  const text = !cd ? "OPEN" : cd.kind === "music" ? cd.track.toUpperCase() : cd.spine;
  const display = useMemo(() => displayTexture(text, readout), [text, readout]);
  useEffect(() => () => display.dispose(), [display]);

  const prints = useMemo(
    () => ({
      panel: printTexture(W, PANEL_H, "#26282b", [
        { text: "DAVETRON", x: 0, y: 0.2, size: 0.1, spacing: 0.018 },
        { text: "PLAY", x: PLAY.x, y: PLAY.y - 0.145, size: 0.05, spacing: 0.004 },
        { text: "EJECT", x: EJECT.x, y: EJECT.y - 0.145, size: 0.05, spacing: 0.004 },
        ...TRANSPORT.map(({ text, x }) => ({ text, x, y: TRANSPORT_Y + 0.09, size: 0.038, spacing: 0.003 })),
      ]),
      arm: printTexture(0.5, 0.1, "#c9cccf", [
        { text: "VERTICAL DISC", x: 0, y: 0.02, size: 0.036, spacing: 0.004 },
        { text: "LOADING MECHANISM", x: 0, y: -0.02, size: 0.036, spacing: 0.002 },
      ]),
    }),
    [],
  );
  useEffect(
    () => () => {
      prints.panel.dispose();
      prints.arm.dispose();
    },
    [prints],
  );

  return (
    <group position={PLAYER_POS} rotation-y={PLAYER_YAW}>
      {/* Wooden sides and the chassis between them */}
      {[-1, 1].map((side) => (
        <Part key={side} size={[0.1, H, 0.98]} bevel={0.012} position={[side * (W / 2 + 0.052), H / 2, -0.14]} material={kit.playerWood} />
      ))}
      <Part size={[W, H - 0.02, 0.6]} position={[0, H / 2, -0.32]} material={kit.blackSteel} />
      <Part size={[W - 0.03, H - PANEL_H - 0.2, 0.02]} bevel={0.004} position={[0, PANEL_H + 0.18 + (H - PANEL_H - 0.2) / 2, -0.01]} material={kit.brushed} />

      {/* Well the disc drops into */}
      <mesh position={[0, HUB_Y, 0.002]} material={kit.casingDark} receiveShadow>
        <ringGeometry args={[0.615, 0.625, 96]} />
      </mesh>
      <mesh position={[0, HUB_Y, 0.05]} rotation-x={Math.PI / 2} material={kit.blackPlastic}>
        <cylinderGeometry args={[0.17, 0.17, 0.09, 48]} />
      </mesh>
      {/* Disc guides */}
      {[-1, 1].map((side) => (
        <Part key={side} size={[0.05, 0.07, 0.1]} bevel={0.01} position={[side * 0.36, HUB_Y - 0.52, 0.05]} material={kit.blackPlastic} />
      ))}

      {/* Clamp arm in front of the disc */}
      <Part size={[0.56, 0.11, 0.014]} bevel={0.004} position={[-0.38, HUB_Y, 0.17]} material={kit.blackPlastic} />
      <mesh position={[-0.42, HUB_Y, 0.1785]}>
        <planeGeometry args={[0.5, 0.1]} />
        <meshStandardMaterial map={prints.arm} transparent roughness={0.6} />
      </mesh>
      <mesh position={[0, HUB_Y, 0.19]} rotation-x={Math.PI / 2} material={kit.brushed} castShadow>
        <cylinderGeometry args={[0.185, 0.192, 0.07, 72]} />
      </mesh>
      <mesh position={[0, HUB_Y, 0.23]} rotation-x={Math.PI / 2} material={kit.chrome} castShadow>
        <cylinderGeometry args={[0.045, 0.05, 0.02, 40]} />
      </mesh>

      {/* Display bar */}
      <Part size={[W - 0.02, 0.2, 0.28]} position={[0, PANEL_H + 0.09, 0.12]} material={kit.casingDark} />
      <Part size={[1.02, 0.13, 0.01]} bevel={0.004} position={[0, PANEL_H + 0.09, 0.262]} material={kit.interior} />
      <mesh position={[0, PANEL_H + 0.09, 0.2685]}>
        <planeGeometry args={[0.97, 0.11]} />
        <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={display} emissiveIntensity={1.1} roughness={0.3} />
      </mesh>

      {/* Glass front, with the green edge real glass has */}
      <Part size={[W, H - PANEL_H - 0.03, 0.022]} bevel={0.003} position={[0, PANEL_H + (H - PANEL_H) / 2 + 0.005, 0.33]} material={kit.glass} castShadow={false} renderOrder={2} />
      <Part size={[W, 0.006, 0.024]} bevel={0.002} position={[0, H - 0.012, 0.33]} material={kit.glassEdge} castShadow={false} />
      {[-1, 1].map((side) => (
        <Part key={side} size={[0.006, H - PANEL_H - 0.03, 0.024]} bevel={0.002} position={[side * (W / 2 - 0.003), PANEL_H + (H - PANEL_H) / 2 + 0.005, 0.33]} material={kit.glassEdge} castShadow={false} />
      ))}

      {/* Control panel */}
      <Part size={[W, PANEL_H, 0.4]} bevel={0.014} position={[0, PANEL_H / 2, PANEL_Z - 0.2]} material={kit.faceplate} />
      <group position={[0, PANEL_H / 2, PANEL_Z]}>
        <mesh position-z={0.001}>
          <planeGeometry args={[W, PANEL_H]} />
          <meshStandardMaterial map={prints.panel} transparent roughness={0.7} />
        </mesh>
        <Pressable position={[PLAY.x, PLAY.y, 0]} onPress={controls.play}>
          <Knob r={PLAY.r} lit={cd !== null} />
        </Pressable>
        <Pressable position={[EJECT.x, EJECT.y, 0]} onPress={controls.eject}>
          <Knob r={EJECT.r} lit={cd !== null} />
        </Pressable>
        {TRANSPORT.map(({ text, x, action }) => (
          <Pressable key={text} position={[x, TRANSPORT_Y, 0]} onPress={controls[action]}>
            <Knob r={0.042} />
          </Pressable>
        ))}
      </group>
    </group>
  );
}
