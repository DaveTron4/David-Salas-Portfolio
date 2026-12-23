import { useEffect, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode, type BloomEffect } from "postprocessing";
import * as THREE from "three";
import { cds } from "./cds";
import { approach, frameStep, heldDistance, moved, setCursor } from "./layout";
import { Life } from "./life";
import { BackTo } from "./Part";
import CdItem from "./CdItem";
import Neon from "./Neon";
import Player, { type PlayerControls } from "./Player";
import Lockers from "./Lockers";
import Rig, { type Flight } from "./Rig";
import Room from "./Room";
import Board from "./Board";
import Desk from "./Desk";
import Station from "./Station";
import { FOV, type Inset } from "./view";
import Tower from "./Tower";

export interface SceneProps {
  /** CDs whose tray is pushed out. */
  out: ReadonlySet<number>;
  /** CD being held open in front of the camera. */
  active: number | null;
  /** CD sitting in the player. */
  loaded: number | null;
  toggleTray: (i: number) => void;
  open: (i: number) => void;
  load: (i: number) => void;
  controls: PlayerControls;
  /** Text on the right of the player's display. */
  readout: string;
  playing: boolean;
  reducedMotion: boolean;
  progress: RefObject<number>;
  inset: Inset;
  /** Name on two lines, for tall screens. */
  stacked: boolean;
  /** Locker that is open in the experience section. */
  openJob: number | null;
  toggleJob: (i: number) => void;
  /** Puts the open case back, or closes the open locker. */
  onBack: () => void;
  /** Jump between far sections, which skips the ones between. */
  flight: RefObject<Flight | null>;
  /** The first picture is on screen. */
  onReady: () => void;
}

/**
 * Lamplight on shiny edges can be thousands of times brighter than the room, or overflow. The glow would
 * then flash, or black out the whole picture. This is as bright as a pixel may get; bulbs are about 5.
 */
const BRIGHTEST = 16;
THREE.ShaderChunk.opaque_fragment += `\ngl_FragColor.rgb = mix(vec3(0.0), min(gl_FragColor.rgb, vec3(${BRIGHTEST.toFixed(1)})), greaterThanEqual(gl_FragColor.rgb, vec3(0.0)));`;
/** The same for whatever the contact shadows pass on. A broken pixel then stays a single pixel. */
const guardGlow = (bloom: BloomEffect | null) => {
  if (!bloom) return;
  const { luminanceMaterial } = bloom;
  luminanceMaterial.fragmentShader = luminanceMaterial.fragmentShader.replace(
    "texture2D(inputBuffer,vUv);",
    `$&texel.rgb=mix(vec3(0.0),min(texel.rgb,vec3(${BRIGHTEST.toFixed(1)})),greaterThanEqual(texel.rgb,vec3(0.0)));`,
  );
  luminanceMaterial.needsUpdate = true;
};

/** Soft contact shadows where parts meet. Skipped on small screens to save battery. */
function Effects() {
  const small = useThree(({ size }) => size.width < 600);
  return small ? (
    <EffectComposer multisampling={4}>
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  ) : (
    <EffectComposer multisampling={4}>
      <N8AO aoRadius={0.4} distanceFalloff={0.6} intensity={2.6} quality="medium" halfRes />
      <Bloom ref={guardGlow} mipmapBlur intensity={0.55} luminanceThreshold={1} luminanceSmoothing={0.3} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}

/** How far behind a held case the sheet is, and a size that covers the view from anywhere. */
const BEHIND = 1.6;
const BACKDROP_SIZE: [number, number] = [60, 40];

/** Behind an open case: dims the room, and a click puts the case back. */
function CaseBackdrop({ shown, onBack, reducedMotion }: { shown: boolean; onBack: () => void; reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null!);
  const mesh = useRef<THREE.Mesh>(null!);
  const amount = useRef(0);
  useFrame(({ camera, invalidate }, delta) => {
    const wanted = shown ? 1 : 0;
    if (amount.current !== wanted) {
      amount.current = approach(amount.current, wanted, frameStep(delta, reducedMotion) / 0.7);
      invalidate();
    }
    mesh.current.visible = amount.current > 0;
    (mesh.current.material as THREE.Material).opacity = amount.current * 0.5;
    camera.getWorldDirection(group.current.position).multiplyScalar(heldDistance(camera as THREE.PerspectiveCamera) + BEHIND).add(camera.position);
    group.current.quaternion.copy(camera.quaternion);
  });
  return (
    <group ref={group}>
      <mesh ref={mesh} raycast={() => null}>
        <planeGeometry args={BACKDROP_SIZE} />
        <meshBasicMaterial color="#0a0604" transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {shown && (
        <BackTo onBack={onBack}>
          <planeGeometry args={BACKDROP_SIZE} />
          <meshBasicMaterial visible={false} />
        </BackTo>
      )}
    </group>
  );
}

/** Reports once the room has been drawn. */
function FirstFrame({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(({ invalidate }) => {
    if (frames.current > 2) return;
    // The first frame compiles the shaders, so its picture is up once the next ones start
    if (++frames.current === 3) onReady();
    else invalidate();
  });
  return null;
}

/** Shadows are only drawn again when something moves, not while the camera does. */
function Shadows({ stacked }: { stacked: boolean }) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    moved({ gl, invalidate });
  }, [gl, invalidate, stacked]);
  return null;
}

export default function Scene({
  out,
  active,
  loaded,
  toggleTray,
  open,
  load,
  controls,
  readout,
  playing,
  reducedMotion,
  progress,
  inset,
  stacked,
  openJob,
  toggleJob,
  onBack,
  flight,
  onReady,
}: SceneProps) {
  useEffect(() => () => setCursor(""), []);
  return (
    <Canvas
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ fov: FOV, near: 0.5, far: 80, manual: true }}
      onCreated={({ gl }) => {
        // Asking for errors makes the page wait for every shader to finish compiling.
        gl.debug.checkShaderErrors = import.meta.env.DEV;
      }}
      role="img"
      aria-label="A warm room with a concrete wall. David Salas Carrascal is written in red neon under caged lamps. Below it, a CD tower, a CD player and an oscilloscope stand on a wire rack with a walnut top, among books, plants and posters. To the right, a green shelf holds manga and a Totoro lamp, next to red and blue lockers covered in stickers with a Rei plush on top, then a corkboard about David with photos, a calendar and keychains under a Venezuelan flag, and a walnut desk with a monitor, a retro keyboard, two pool ball pen holders and a glass-sided PC lit purple, under shelves of plants, books and a small creature in a jar. Use the lists beside the scene to operate it by keyboard."
    >
      <color attach="background" args={["#150e09"]} />
      <Rig progress={progress} flight={flight} inset={inset} stacked={stacked} openJob={openJob} reducedMotion={reducedMotion} />
      <Shadows stacked={stacked} />
      <Room stacked={stacked} progress={progress} />
      <Station stacked={stacked} playing={playing} />
      <Lockers openJob={openJob} onToggle={toggleJob} onBack={onBack} reducedMotion={reducedMotion} />
      <Board />
      <Desk />
      <Neon stacked={stacked} />
      <Life still={reducedMotion} />
      <CaseBackdrop shown={active !== null} onBack={onBack} reducedMotion={reducedMotion} />
      <FirstFrame onReady={onReady} />
      <Tower out={out} toggleTray={toggleTray} reducedMotion={reducedMotion} />
      <Player loaded={loaded} controls={controls} readout={readout} />
      {cds.map((cd, i) => (
        <CdItem
          key={cd.id}
          cd={cd}
          index={i}
          out={out.has(i)}
          active={active === i}
          loaded={loaded === i}
          playing={loaded === i && playing}
          toggleTray={toggleTray}
          open={open}
          load={load}
          reducedMotion={reducedMotion}
        />
      ))}
      <Effects />
    </Canvas>
  );
}
