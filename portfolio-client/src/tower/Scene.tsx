import { useEffect, type RefObject } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { EffectComposer, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { cds } from "./cds";
import { setCursor } from "./layout";
import CdItem from "./CdItem";
import Player, { type PlayerControls } from "./Player";
import Lockers from "./Lockers";
import Letters from "./Letters";
import Rig, { FOV, type Inset } from "./Rig";
import Room from "./Room";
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
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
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
}: SceneProps) {
  useEffect(() => () => setCursor(""), []);
  return (
    <Canvas
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ fov: FOV, near: 0.5, far: 80, manual: true }}
      role="img"
      aria-label="The name David Salas in steel letters on a concrete wall, above a gray CD tower and a vertical CD player on a steel and oak shelf, with a bank of steel lockers below. Use the lists beside it to operate it by keyboard."
    >
      <color attach="background" args={["#4c4b49"]} />
      <Rig progress={progress} inset={inset} stacked={stacked} openJob={openJob} reducedMotion={reducedMotion} />
      <Lockers openJob={openJob} onToggle={toggleJob} stacked={stacked} reducedMotion={reducedMotion} />
      <Room />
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
