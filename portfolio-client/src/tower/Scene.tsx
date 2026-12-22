import { useEffect, type RefObject } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { cds } from "./cds";
import { moved, setCursor } from "./layout";
import CdItem from "./CdItem";
import Player, { type PlayerControls } from "./Player";
import Lockers from "./Lockers";
import Letters from "./Letters";
import Rig, { FOV, type Inset } from "./Rig";
import Room from "./Room";
import Board from "./Board";
import Desk from "./Desk";
import Station from "./Station";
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
  /** Whether the phone on the desk says the address was copied. */
  copied: boolean;
  onPhone: () => void;
}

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
      <Bloom mipmapBlur intensity={0.55} luminanceThreshold={1} luminanceSmoothing={0.3} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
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
  copied,
  onPhone,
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
      aria-label="A warm room with a concrete wall. The name David Salas hangs in steel letters under caged lamps. Below it, a CD tower and CD player stand on a wire rack with a walnut top, among books, plants and posters. To the right are tall red and blue lockers covered in stickers, then a corkboard about David and a walnut desk with a monitor, speakers and a leather chair under shelves of plants and books. Use the lists beside the scene to operate it by keyboard."
    >
      <color attach="background" args={["#150e09"]} />
      <Rig progress={progress} inset={inset} stacked={stacked} openJob={openJob} reducedMotion={reducedMotion} />
      <Shadows stacked={stacked} />
      <Room stacked={stacked} progress={progress} />
      <Station stacked={stacked} />
      <Lockers openJob={openJob} onToggle={toggleJob} reducedMotion={reducedMotion} />
      <Board />
      <Desk copied={copied} onPhone={onPhone} />
      <Letters stacked={stacked} />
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
