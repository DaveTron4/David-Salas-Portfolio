import { useCallback, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BACKLIGHT, BOARD, CEILING_LAMPS, DESK_LAMP_BULB, DESK_X, LOCKERS_X, moved, NAME_Y, SHELF_LIGHT, shadowIn, smooth, TIFFANY, TRACK, WALL_LAMP, WALL_Z, type Zone } from "./layout";
import { flicker, time } from "./life";

type Position = [number, number, number];
interface Beam {
  from: Position;
  to: Position;
  angle: number;
  intensity: number;
  color: string;
}
interface Bulb {
  at: THREE.Vector3;
  intensity: number;
  color: string;
}

/** How bright each end is while the camera is `p` along: down as it leaves, up again on arrival. */
const levels = (p: number, handover: number) =>
  p < handover
    ? { arrived: false, level: smooth(Math.min(1, (handover - p) / 0.15)) }
    : { arrived: true, level: smooth(Math.min(1, (p - handover) / 0.4)) };

const AMBER = "#ffc592";
const BEAMS: { zone: Zone; handover: number; near: Beam; far: Beam }[] = [
  {
    zone: "name",
    handover: 2.17,
    near: { from: [0, NAME_Y + 2.2, 1.6], to: [0, NAME_Y - 1.5, WALL_Z], angle: 1.2, intensity: 15, color: AMBER },
    // The middle head on the rail over the corkboard
    far: { from: [BOARD.x, TRACK.y - 0.9, TRACK.z], to: [BOARD.x, 3.4, -1.2], angle: 0.8, intensity: 82, color: AMBER },
  },
  {
    zone: "station",
    handover: 2.4,
    near: { from: [-1.6, 9, 8.4], to: [0.1, 0.9, -0.4], angle: 0.56, intensity: 80, color: AMBER },
    // Soft wash over the desk and its shelves
    far: { from: [DESK_X - 4, 13, 13], to: [DESK_X, 3.2, -1], angle: 0.6, intensity: 230, color: "#ffd0a4" },
  },
  {
    zone: "lockers",
    handover: 2.85,
    near: { from: [LOCKERS_X + 4, 11, 12.5], to: [LOCKERS_X + 5.8, 0.4, 0], angle: 0.64, intensity: 215, color: AMBER },
    // The chrome lamp on the desk
    far: { from: DESK_LAMP_BULB.toArray(), to: DESK_LAMP_BULB.clone().add(new THREE.Vector3(0.9, -3.6, 0.9)).toArray(), angle: 1.02, intensity: 120, color: "#ffc98c" },
  },
];

/** Where the pendants' light goes, in order. Phones have two pendants, so only the first two apply. */
const FAR_BULBS: Bulb[] = [
  { at: BACKLIGHT, intensity: 46, color: "#ff5a2a" },
  { at: WALL_LAMP.clone().add(new THREE.Vector3(0, -0.35, 0)), intensity: 15, color: "#ff9a50" },
  { at: SHELF_LIGHT, intensity: 9, color: "#ffc268" },
];
/** The neon name lights the wall and the room in front of it, then its light moves to the glass lamp on the sideboard. */
const NEON: Bulb = { at: new THREE.Vector3(0, NAME_Y - 0.2, 0.9), intensity: 26, color: "#ff2a16" };
const SIDEBOARD: Bulb = { at: TIFFANY.clone().add(new THREE.Vector3(0, 1.9, 0)), intensity: 11, color: "#ffb566" };

function TravelingBeam({ beam: { zone, handover, near, far }, progress, detail }: { beam: (typeof BEAMS)[number]; progress: RefObject<number>; detail: number }) {
  const spot = useRef<THREE.SpotLight>(null!);
  const target = useMemo(() => new THREE.Object3D(), []);
  const place = useRef<Beam | null>(null);
  const ref = useCallback(
    (light: THREE.SpotLight | null) => {
      if (!light) return;
      spot.current = light;
      place.current = null;
      const forget = [shadowIn(zone)(light), shadowIn("desk")(light)];
      return () => forget.forEach((f) => f?.());
    },
    [zone],
  );
  useFrame((state) => {
    const { arrived, level } = levels(progress.current, handover);
    const next = arrived ? far : near;
    spot.current.intensity = next.intensity * level;
    if (place.current === next) return;
    place.current = next;
    spot.current.position.set(...next.from);
    spot.current.angle = next.angle;
    spot.current.color.set(next.color);
    target.position.set(...next.to);
    target.updateMatrixWorld();
    moved(state, "desk");
  });
  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={ref}
        target={target}
        penumbra={1}
        decay={1.6}
        castShadow
        shadow-mapSize={[detail, detail]}
        shadow-camera-near={0.4}
        shadow-radius={8}
        shadow-normalBias={0.03}
        shadow-bias={-0.0004}
      />
    </>
  );
}

function TravelingBulb({ near, far, progress, flickers = false }: { near: Bulb; far: Bulb | undefined; progress: RefObject<number>; flickers?: boolean }) {
  const bulb = useRef<THREE.PointLight>(null!);
  useFrame(() => {
    const { arrived, level } = levels(progress.current, BEAMS[0].handover);
    const next = arrived ? far : near;
    bulb.current.intensity = next ? next.intensity * level * (flickers && !arrived ? flicker(time.value) : 1) : 0;
    if (!next) return;
    bulb.current.position.copy(next.at);
    bulb.current.color.set(next.color);
  });
  return <pointLight ref={bulb} distance={14} decay={1.8} />;
}

/**
 * Lights shared by the two ends of the room, which are never in view together. Every light costs
 * time on every pixel, so the ones from the start move to the far end instead of adding more.
 */
export default function TravelingLights({ progress, stacked, detail }: { progress: RefObject<number>; stacked: boolean; detail: number }) {
  return (
    <>
      {BEAMS.map((beam) => (
        <TravelingBeam key={`${beam.zone}${detail}`} beam={beam} progress={progress} detail={detail} />
      ))}
      {CEILING_LAMPS[stacked ? "stacked" : "wide"].map((near, i) => (
        <TravelingBulb key={near.x} near={{ at: near, intensity: 6, color: "#ffa050" }} far={FAR_BULBS[i]} progress={progress} />
      ))}
      <TravelingBulb near={NEON} far={SIDEBOARD} progress={progress} flickers />
    </>
  );
}
