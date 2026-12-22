import { useCallback, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BACKLIGHT, BOARD, CEILING_LAMPS, DESK_LAMP_BULB, DESK_X, LOCKERS_X, moved, SHELF_LAMP, shadowIn, smooth, TRACK, WALL_Z, type Zone } from "./layout";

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
    near: { from: [0.3, 9.4, 1.2], to: [0.1, 7, WALL_Z], angle: 1.15, intensity: 16, color: AMBER },
    // The middle head on the rail over the corkboard
    far: { from: [BOARD.x, TRACK.y - 0.9, TRACK.z], to: [BOARD.x, 2.9, -1.2], angle: 0.72, intensity: 66, color: AMBER },
  },
  {
    zone: "station",
    handover: 2.4,
    near: { from: [-1.2, 8.6, 8], to: [0.1, 0.8, -0.4], angle: 0.5, intensity: 75, color: AMBER },
    // Soft wash over the desk and its shelves
    far: { from: [DESK_X - 4, 13, 13], to: [DESK_X, 3.2, -1], angle: 0.6, intensity: 230, color: "#ffd0a4" },
  },
  {
    zone: "lockers",
    handover: 2.85,
    near: { from: [LOCKERS_X + 3.4, 10.5, 12.5], to: [LOCKERS_X + 5, 0.2, 0], angle: 0.62, intensity: 215, color: AMBER },
    // The black lamp on the desk
    far: { from: DESK_LAMP_BULB.toArray(), to: DESK_LAMP_BULB.clone().add(new THREE.Vector3(-1.5, -3.6, 1)).toArray(), angle: 0.95, intensity: 125, color: "#ffc98c" },
  },
];

/** Where the pendants' light goes, in order. Phones have two pendants, so only the first two apply. */
const FAR_BULBS: Bulb[] = [
  { at: BACKLIGHT, intensity: 115, color: "#ff3a18" },
  { at: SHELF_LAMP, intensity: 7, color: "#ffc268" },
];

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

function TravelingBulb({ near, far, progress }: { near: THREE.Vector3; far: Bulb | undefined; progress: RefObject<number> }) {
  const bulb = useRef<THREE.PointLight>(null!);
  useFrame(() => {
    const { arrived, level } = levels(progress.current, BEAMS[0].handover);
    const next = arrived ? far : { at: near, intensity: 5, color: "#ffa050" };
    bulb.current.intensity = next ? next.intensity * level : 0;
    if (!next) return;
    bulb.current.position.copy(next.at);
    bulb.current.color.set(next.color);
  });
  return <pointLight ref={bulb} distance={12} decay={1.8} />;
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
        <TravelingBulb key={near.x} near={near} far={FAR_BULBS[i]} progress={progress} />
      ))}
    </>
  );
}
