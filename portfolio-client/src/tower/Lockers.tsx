import { memo, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { labelTape, plateTexture } from "./art";
import { jobs, type Job } from "./jobs";
import { kit } from "./kit";
import { approach, frameStep, LOCKER_D, LOCKER_H, LOCKER_W, lockerBank, smooth, WALL_Z } from "./layout";
import Part, { Pressable } from "./Part";
import Prop from "./Props";

const DOOR_W = LOCKER_W - 0.12;
const DOOR_H = LOCKER_H - 0.12;
const SWING = 1.95;
const TAPE_H = 0.135;

/** Lays the tapes out in rows, leaving the handle side free. */
function layOutTapes(technologies: string[]) {
  const left = -DOOR_W / 2 + 0.16;
  const right = DOOR_W / 2 - 0.42;
  let x = left;
  let y = -0.1;
  return technologies.map((text, i) => {
    const { texture, aspect } = labelTape(text);
    const width = aspect * TAPE_H;
    if (x > left && x + width > right) {
      x = left;
      y -= TAPE_H + 0.055;
    }
    const tape = {
      text,
      texture,
      width,
      x: x + width / 2,
      y,
      // Stuck on by hand, so never quite straight.
      tilt: (((i * 7 + text.length * 3) % 5) - 2) * 0.008,
    };
    x += width + 0.06;
    return tape;
  });
}

function Locker({
  job,
  index,
  open,
  position,
  onToggle,
  reducedMotion,
}: {
  job: Job;
  index: number;
  open: boolean;
  position: THREE.Vector3;
  onToggle: (i: number) => void;
  reducedMotion: boolean;
}) {
  const door = useRef<THREE.Group>(null!);
  const contents = useRef<THREE.Group>(null!);
  const t = useRef(0);
  const tapes = useMemo(() => layOutTapes(job.technologies), [job]);
  const plate = useMemo(() => plateTexture(index + 1, job.plate), [index, job]);
  useEffect(
    () => () => {
      tapes.forEach(({ texture }) => texture.dispose());
      plate.dispose();
    },
    [tapes, plate],
  );

  useFrame(({ invalidate }, delta) => {
    const target = open ? 1 : 0;
    if (t.current === target) return;
    t.current = approach(t.current, target, frameStep(delta, reducedMotion) / 0.9);
    door.current.rotation.y = -smooth(t.current) * SWING;
    contents.current.visible = t.current > 0;
    invalidate();
  });

  // The current job is the one door in color.
  const paint = index === 0 ? kit.lockerAccent : kit.locker;
  return (
    <group position={position}>
      {/* Frame */}
      {[-1, 1].map((side) => (
        <Part key={`v${side}`} size={[0.05, LOCKER_H, 0.05]} bevel={0.005} position={[side * (LOCKER_W / 2 - 0.025), 0, -0.02]} material={kit.lockerFrame} />
      ))}
      {[-1, 1].map((side) => (
        <Part key={`h${side}`} size={[LOCKER_W, 0.05, 0.05]} bevel={0.005} position={[0, side * (LOCKER_H / 2 - 0.025), -0.02]} material={kit.lockerFrame} />
      ))}

      <group ref={contents} visible={false} position={[0.08, -LOCKER_H / 2 + 0.05, -0.62]}>
        <Prop name={job.prop} />
      </group>

      <group ref={door} position={[-DOOR_W / 2, 0, 0.012]}>
        <Pressable position-x={DOOR_W / 2} onPress={() => onToggle(index)}>
          <Part size={[DOOR_W, DOOR_H, 0.04]} bevel={0.01} material={paint} />
          {/* Folded edges on the back of the door */}
          {[-1, 1].map((side) => (
            <Part key={side} size={[0.03, DOOR_H - 0.06, 0.07]} bevel={0.004} position={[side * (DOOR_W / 2 - 0.03), 0, -0.05]} material={paint} />
          ))}
          <Part size={[DOOR_W - 0.3, 0.2, 0.03]} bevel={0.006} position={[0, 0, -0.034]} material={paint} />
          {/* Pressed louvres */}
          {[0.55, 0.47, 0.39].map((y) => (
            <group key={y} position={[0, y, 0.02]}>
              <Part size={[0.92, 0.024, 0.006]} bevel={0.002} position-y={-0.016} material={kit.interior} castShadow={false} />
              <Part size={[0.94, 0.032, 0.03]} bevel={0.012} position={[0, 0.008, 0.008]} rotation-x={0.5} material={paint} />
            </group>
          ))}
          {/* Name plate in its holder */}
          <Part size={[1.13, 0.26, 0.018]} bevel={0.006} position={[-0.165, 0.165, 0.026]} material={kit.blackSteel} />
          <mesh position={[-0.165, 0.165, 0.0362]} receiveShadow>
            <planeGeometry args={[1.07, 0.214]} />
            <meshStandardMaterial map={plate} roughness={0.7} />
          </mesh>
          {tapes.map(({ text, texture, width, x, y, tilt }) => (
            <group key={text} position={[x, y, 0.024]} rotation-z={tilt}>
              <Part size={[width, TAPE_H, 0.01]} bevel={0.002} material={kit.blackPlastic} />
              <mesh position-z={0.0056} receiveShadow>
                <planeGeometry args={[width, TAPE_H]} />
                <meshStandardMaterial map={texture} roughness={0.35} />
              </mesh>
            </group>
          ))}
          {/* Recessed handle with latch */}
          <group position={[DOOR_W / 2 - 0.2, -0.03, 0.02]}>
            <Part size={[0.2, 0.44, 0.014]} bevel={0.006} material={kit.lockerFrame} />
            <Part size={[0.15, 0.38, 0.008]} bevel={0.004} position-z={0.005} material={kit.interior} castShadow={false} />
            <Part size={[0.1, 0.17, 0.05]} bevel={0.014} position={[0, 0.04, 0.02]} material={kit.locker} />
          </group>
        </Pressable>
      </group>
    </group>
  );
}

function Lockers({
  openJob,
  onToggle,
  stacked,
  reducedMotion,
}: {
  openJob: number | null;
  onToggle: (i: number) => void;
  stacked: boolean;
  reducedMotion: boolean;
}) {
  const bank = useMemo(() => lockerBank(jobs.length, stacked), [stacked]);
  const { width, height, center, top, bottom, cells } = bank;
  const lamp = useRef<THREE.PointLight>(null!);
  const columns = Math.round(width / LOCKER_W);
  const rows = Math.round(height / LOCKER_H);
  const back = -LOCKER_D;

  // One lamp serves all lockers: adding lights on the fly would recompile every material.
  useFrame(({ invalidate }, delta) => {
    const target = openJob === null ? 0 : 5;
    if (openJob !== null) lamp.current.position.copy(cells[openJob]).add(new THREE.Vector3(0.25, 0.5, -0.12));
    if (lamp.current.intensity === target) return;
    lamp.current.intensity = approach(lamp.current.intensity, target, frameStep(delta, reducedMotion) * 7);
    invalidate();
  });

  return (
    <>
      <pointLight ref={lamp} color="#fff2de" intensity={0} distance={2.6} decay={2} />
      <group position={[0, center.y, center.z]}>
        <Part size={[width - 0.02, height, 0.03]} position={[0, 0, back]} material={kit.lockerInside} />
        {Array.from({ length: columns + 1 }, (_, i) => (
          <Part key={`c${i}`} size={[0.03, height, LOCKER_D]} position={[i * LOCKER_W - width / 2, 0, back / 2 - 0.02]} material={i === 0 || i === columns ? kit.lockerFrame : kit.lockerInside} />
        ))}
        {Array.from({ length: rows + 1 }, (_, i) => (
          <Part key={`r${i}`} size={[width, 0.03, LOCKER_D]} position={[0, i * LOCKER_H - height / 2, back / 2 - 0.02]} material={i === rows ? kit.lockerFrame : kit.lockerInside} />
        ))}
      </group>
      <Part size={[width + 0.08, 0.05, LOCKER_D + 0.1]} bevel={0.012} position={[0, top + 0.03, center.z + back / 2 + 0.02]} material={kit.lockerFrame} />
      <Part size={[width - 0.1, 0.3, LOCKER_D - 0.15]} position={[0, bottom - 0.16, center.z + back / 2 - 0.06]} material={kit.blackSteel} />
      {/* Floor */}
      <mesh position={[0, bottom - 0.31, WALL_Z + 9]} rotation-x={-Math.PI / 2} material={kit.floor} receiveShadow>
        <planeGeometry args={[24, 18]} />
      </mesh>
      {jobs.map((job, i) => (
        <Locker key={job.plate} job={job} index={i} open={openJob === i} position={cells[i]} onToggle={onToggle} reducedMotion={reducedMotion} />
      ))}
    </>
  );
}

export default memo(Lockers);
