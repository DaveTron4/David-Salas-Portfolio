import { useEffect, useLayoutEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { EffectComposer, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { cds } from "./cds";
import { ENVIRONMENT_ROTATION, kit } from "./kit";
import { setCursor } from "./layout";
import CdItem from "./CdItem";
import Player, { type PlayerControls } from "./Player";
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
}

function Rig() {
  const { camera, size, scene, invalidate } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const distance = Math.max(4.3 / (2 * half), 5.5 / (2 * half * aspect)) + 1;
    const target = new THREE.Vector3(0, 1.6, 0);
    cam.position.set(0, target.y + distance * 0.12, distance);
    cam.lookAt(target);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    invalidate();
  }, [camera, size, invalidate]);
  useLayoutEffect(() => {
    scene.environment = kit.environment;
    scene.environmentIntensity = 0.8;
    scene.environmentRotation.copy(ENVIRONMENT_ROTATION);
    invalidate();
  }, [scene, invalidate]);
  return null;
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
}: SceneProps) {
  useEffect(() => () => setCursor(""), []);
  return (
    <Canvas
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ fov: 24, near: 0.5, far: 80 }}
      role="img"
      aria-label="A gray CD tower and a vertical CD player on a steel and oak shelf. Use the CD list to operate it by keyboard."
    >
      <color attach="background" args={["#4c4b49"]} />
      <Rig />
      <Room />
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
