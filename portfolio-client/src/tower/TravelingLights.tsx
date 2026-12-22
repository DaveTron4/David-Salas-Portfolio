import { useCallback, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BOARD, CEILING_LAMPS, DESK_LAMP_BULB, moved, shadowIn, smooth, TRACK_SPOT, WALL_Z } from "./layout";

/** Scroll progress past which the name is out of view and the lights belong to the desk. */
const HANDOVER = 2.17;

const NAME = { from: new THREE.Vector3(0.3, 9.4, 1.2), to: new THREE.Vector3(0.1, 7, WALL_Z), angle: 1.15, spot: 16, bulb: 5 };
const DESK = { from: TRACK_SPOT, to: new THREE.Vector3(BOARD.x, 2.9, -1.2), angle: 0.72, spot: 62, bulb: 13 };

const inName = shadowIn("name");
const inDesk = shadowIn("desk");

/**
 * One spotlight and one bulb shared by the two ends of the room, which are never in view together.
 * Every light costs time on every pixel, so these move to the desk instead of adding two more.
 */
export default function TravelingLights({ progress, stacked, detail }: { progress: RefObject<number>; stacked: boolean; detail: number }) {
  const spot = useRef<THREE.SpotLight>(null!);
  const bulb = useRef<THREE.PointLight>(null!);
  const target = useMemo(() => new THREE.Object3D(), []);
  const pendant = CEILING_LAMPS[stacked ? "stacked" : "wide"][0];
  const place = useRef<typeof NAME | null>(null);

  const spotRef = useCallback((light: THREE.SpotLight | null) => {
    if (!light) return;
    spot.current = light;
    place.current = null;
    const forget = [inName(light), inDesk(light)];
    return () => forget.forEach((f) => f?.());
  }, []);

  useFrame((state) => {
    const p = progress.current;
    const next = p < HANDOVER ? NAME : DESK;
    // Off while they move, then up as the desk comes into view
    const level = next === NAME ? smooth(THREE.MathUtils.clamp((HANDOVER - p) / 0.15, 0, 1)) : smooth(THREE.MathUtils.clamp((p - HANDOVER) / 0.4, 0, 1));
    spot.current.intensity = next.spot * level;
    bulb.current.intensity = next.bulb * level;
    if (place.current === next) return;
    place.current = next;
    spot.current.position.copy(next.from);
    spot.current.angle = next.angle;
    target.position.copy(next.to);
    target.updateMatrixWorld();
    bulb.current.position.copy(next === NAME ? pendant : DESK_LAMP_BULB);
    moved(state, "desk");
  });

  return (
    <>
      <primitive object={target} />
      <spotLight
        key={detail}
        ref={spotRef}
        target={target}
        color="#ffc592"
        penumbra={1}
        decay={1.6}
        castShadow
        shadow-mapSize={[detail, detail]}
        shadow-camera-near={0.4}
        shadow-radius={8}
        shadow-normalBias={0.03}
        shadow-bias={-0.0004}
      />
      <pointLight ref={bulb} color="#ffac5e" distance={10} decay={1.75} />
    </>
  );
}
