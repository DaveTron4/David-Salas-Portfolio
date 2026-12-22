import { memo, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { plateTexture } from "./art";
import Row from "./Books";
import { jobs, skills, type Job } from "./jobs";
import { kit } from "./kit";
import {
  approach,
  FLOOR_Y,
  frameStep,
  LOCKER_BASE,
  LOCKER_CELLS,
  LOCKER_COLUMNS,
  LOCKER_D,
  LOCKER_FRONT,
  LOCKER_H,
  LOCKER_W,
  LOCKERS_X,
  moved,
  smooth,
} from "./layout";
import { mergeBoxes, type Box } from "./merge";
import Part, { Pressable } from "./Part";
import Plant from "./Plants";
import Prop from "./Props";
import { stickerSheet, type Magnet } from "./stickers";

const DOOR_W = LOCKER_W - 0.14;
const DOOR_H = LOCKER_H - 0.14;
const SWING = 1.95;
const PROP_Y = -1.05;
const TOP_SHELF_Y = 1.75;
const BANK_W = LOCKER_COLUMNS * LOCKER_W;
const BANK_H = LOCKER_H * 2;

/** Slots pressed into the door: six at the top, five at the bottom. */
const SLOTS = [...Array.from({ length: 6 }, (_, i) => DOOR_H / 2 - 0.5 - i * 0.17), ...Array.from({ length: 5 }, (_, i) => -DOOR_H / 2 + 0.45 + i * 0.17)];
const HANDLE = { x: DOOR_W / 2 - 0.3, y: -0.15 };
const PLATE_Y = DOOR_H / 2 - 1.75;

/** Door parts are the same on every locker, so they are built once and shared. */
let doorParts: { paint: THREE.BufferGeometry; dark: THREE.BufferGeometry; metal: THREE.BufferGeometry } | undefined;
const getDoorParts = () =>
  (doorParts ??= {
    paint: mergeBoxes([
      { size: [DOOR_W, DOOR_H, 0.05], at: [0, 0, 0], bevel: 0.014 },
      ...[-1, 1].map((side): Box => ({ size: [0.04, DOOR_H - 0.08, 0.1], at: [side * (DOOR_W / 2 - 0.04), 0, -0.07] })),
      ...SLOTS.map((y): Box => ({ size: [1.3, 0.05, 0.05], at: [0, y + 0.012, 0.034], bevel: 0.02, turn: [0.5, 0, 0] })),
    ]),
    dark: mergeBoxes([
      ...SLOTS.map((y): Box => ({ size: [1.26, 0.035, 0.008], at: [0, y - 0.028, 0.025], bevel: 0.003 })),
      { size: [0.2, 0.86, 0.012], at: [HANDLE.x, HANDLE.y, 0.034], bevel: 0.005 },
    ]),
    metal: mergeBoxes([
      { size: [0.28, 0.96, 0.02], at: [HANDLE.x, HANDLE.y, 0.028], bevel: 0.01 },
      { size: [0.13, 0.42, 0.08], at: [HANDLE.x, HANDLE.y + 0.08, 0.07], bevel: 0.025 },
      // Hinge knuckles
      ...[-1, 0, 1].map((k): Box => ({ size: [0.07, 0.42, 0.07], at: [-DOOR_W / 2 - 0.012, k * 2.6, 0.012], bevel: 0.03 })),
    ]),
  });

function Magnets({ magnets, w, h }: { magnets: Magnet[]; w: number; h: number }) {
  return magnets.map(({ x, y, color }, i) => (
    <mesh key={i} position={[x - w / 2, h / 2 - y, 0.03]} rotation-x={Math.PI / 2} castShadow>
      <cylinderGeometry args={[0.075, 0.085, 0.06, 28]} />
      <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.6} />
    </mesh>
  ));
}

function Locker({
  job,
  index,
  open,
  onToggle,
  reducedMotion,
}: {
  job: Job;
  index: number;
  open: boolean;
  onToggle: (i: number) => void;
  reducedMotion: boolean;
}) {
  const door = useRef<THREE.Group>(null!);
  const contents = useRef<THREE.Group>(null!);
  const t = useRef(0);
  const parts = getDoorParts();
  const { texture: stickers, magnets } = useMemo(
    () =>
      stickerSheet({
        w: DOOR_W,
        h: DOOR_H,
        skills: job.technologies,
        density: 2.2,
        seed: index + 3,
        scale: 150,
        avoid: [
          { x: DOOR_W / 2 - 0.72, y: 0.3, w: 1.44, h: 1.2 },
          { x: DOOR_W / 2 - 0.85, y: DOOR_H / 2 - PLATE_Y - 0.23, w: 1.7, h: 0.46 },
          { x: DOOR_W - 0.55, y: DOOR_H / 2 - HANDLE.y - 0.6, w: 0.55, h: 1.2 },
          { x: DOOR_W / 2 - 0.72, y: DOOR_H - 1.3, w: 1.44, h: 1 },
        ],
      }),
    [job, index],
  );
  const plate = useMemo(() => plateTexture(index + 1, job.plate), [index, job]);
  useEffect(
    () => () => {
      stickers.dispose();
      plate.dispose();
    },
    [stickers, plate],
  );

  useFrame((state, delta) => {
    const target = open ? 1 : 0;
    if (t.current === target) return;
    t.current = approach(t.current, target, frameStep(delta, reducedMotion) / 0.9);
    door.current.rotation.y = -smooth(t.current) * SWING;
    contents.current.visible = t.current > 0;
    moved(state, "lockers");
  });

  const column = index % LOCKER_COLUMNS;
  const inside = LOCKER_W / 2 - 0.1;
  return (
    <group position={LOCKER_CELLS[index]}>
      <group ref={contents} visible={false}>
        {[PROP_Y, TOP_SHELF_Y].map((y) => (
          <Part key={y} size={[LOCKER_W - 0.06, 0.05, LOCKER_D - 0.3]} position={[0, y - 0.025, -LOCKER_D / 2]} material={kit.lockerInside} />
        ))}
        <group position={[0.06, PROP_Y, -1.05]} scale={1.75}>
          <Prop name={job.prop} />
        </group>
        <Row from={-inside} to={index % 2 ? 0.1 : -0.25} y={TOP_SHELF_Y} z={-1.2} height={1.15} depth={0.9} thickness={0.16} seed={index + 30} />
        <Row from={-inside} to={inside - 0.9} y={-LOCKER_H / 2 + 0.05} z={-1.3} height={1.7} depth={1.5} thickness={0.1} seed={index + 50} />
        <Part size={[0.85, 0.6, 0.9]} bevel={0.05} position={[0.65, TOP_SHELF_Y + 0.3, -1.1]} material={index % 2 ? kit.lockerBlue : kit.playerWood} />
      </group>

      <group ref={door} position={[-DOOR_W / 2, 0, 0.012]}>
        <Pressable position-x={DOOR_W / 2} onPress={() => onToggle(index)}>
          <mesh geometry={parts.paint} material={column === 0 ? kit.lockerRed : kit.lockerBlue} castShadow receiveShadow />
          <mesh geometry={parts.dark} material={kit.interior} />
          <mesh geometry={parts.metal} material={kit.nickel} castShadow />
          <Part size={[1.6, 0.38, 0.02]} bevel={0.008} position={[0, PLATE_Y, 0.032]} material={kit.nickel} />
          <mesh position={[0, PLATE_Y, 0.0432]} receiveShadow>
            <planeGeometry args={[1.52, 0.304]} />
            <meshStandardMaterial map={plate} roughness={0.7} />
          </mesh>
          {/* The same collection covers the back of the door */}
          {[0, Math.PI].map((turn) => (
            <group key={turn} rotation-y={turn}>
              <mesh position-z={0.03} receiveShadow>
                <planeGeometry args={[DOOR_W, DOOR_H]} />
                <meshStandardMaterial map={stickers} transparent roughness={0.45} polygonOffset polygonOffsetFactor={-2} />
              </mesh>
              <group position-z={0.02}>
                <Magnets magnets={magnets} w={DOOR_W} h={DOOR_H} />
              </group>
            </group>
          ))}
        </Pressable>
      </group>
    </group>
  );
}

const allSkills = skills.flatMap(({ items }) => items);

/** The end panel that faces the music station holds every skill. */
function SidePanel() {
  const [w, h] = [LOCKER_D - 0.1, BANK_H - 0.2];
  const { texture, magnets } = useMemo(
    () => stickerSheet({ w, h, skills: allSkills, density: 0.3, seed: 77, scale: 110 }),
    [w, h],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={[-BANK_W / 2 - 0.03, 0, -LOCKER_D / 2]} rotation-y={-Math.PI / 2}>
      <mesh position-z={0.012} receiveShadow>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={texture} transparent roughness={0.45} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <Magnets magnets={magnets} w={w} h={h} />
    </group>
  );
}

/** Welded bodies: one red locker, then blue ones. */
function Bodies() {
  const { red, blue, inside } = useMemo(() => {
    const back = -LOCKER_D;
    const body = (c: number): Box[] => {
      const x = (c + 0.5) * LOCKER_W - BANK_W / 2;
      return [
        ...[-1, 1].map((side): Box => ({ size: [0.05, BANK_H, LOCKER_D], at: [x + side * (LOCKER_W / 2 - 0.025), 0, back / 2 - 0.02] })),
        ...[-1, 0, 1].map((k): Box => ({ size: [LOCKER_W, 0.07, LOCKER_D], at: [x, k * (LOCKER_H - 0.035), back / 2 - 0.02] })),
        ...[-1, 1].map((side): Box => ({ size: [0.07, BANK_H, 0.05], at: [x + side * (LOCKER_W / 2 - 0.035), 0, -0.03] })),
      ];
    };
    return {
      red: mergeBoxes(body(0)),
      blue: mergeBoxes(Array.from({ length: LOCKER_COLUMNS - 1 }, (_, i) => body(i + 1)).flat()),
      inside: mergeBoxes([{ size: [BANK_W - 0.04, BANK_H - 0.04, 0.04], at: [0, 0, back] }]),
    };
  }, []);
  useEffect(() => () => [red, blue, inside].forEach((g) => g.dispose()), [red, blue, inside]);
  return (
    <>
      <mesh geometry={red} material={kit.lockerRed} castShadow receiveShadow />
      <mesh geometry={blue} material={kit.lockerBlue} castShadow receiveShadow />
      <mesh geometry={inside} material={kit.lockerInside} receiveShadow />
    </>
  );
}

function Lockers({
  openJob,
  onToggle,
  reducedMotion,
}: {
  openJob: number | null;
  onToggle: (i: number) => void;
  reducedMotion: boolean;
}) {
  const lamp = useRef<THREE.PointLight>(null!);
  const middle = FLOOR_Y + LOCKER_BASE + LOCKER_H;
  const top = middle + LOCKER_H;

  // One lamp serves all lockers: adding lights on the fly would recompile every material.
  useFrame(({ invalidate }, delta) => {
    const target = openJob === null ? 0 : 9;
    if (openJob !== null) lamp.current.position.copy(LOCKER_CELLS[openJob]).add(new THREE.Vector3(0.35, 1.3, -0.35));
    if (lamp.current.intensity === target) return;
    lamp.current.intensity = approach(lamp.current.intensity, target, frameStep(delta, reducedMotion) * 12);
    invalidate();
  });

  return (
    <>
      <pointLight ref={lamp} color="#ffd9a6" intensity={0} distance={4.5} decay={1.8} />
      <group position={[LOCKERS_X + BANK_W / 2, middle, LOCKER_FRONT]}>
        <Bodies />
        <SidePanel />
      </group>
      <Part
        size={[BANK_W - 0.2, LOCKER_BASE, LOCKER_D - 0.2]}
        position={[LOCKERS_X + BANK_W / 2, FLOOR_Y + LOCKER_BASE / 2, LOCKER_FRONT - LOCKER_D / 2 - 0.06]}
        material={kit.blackSteel}
      />
      {jobs.map((job, i) => (
        <Locker key={job.plate} job={job} index={i} open={openJob === i} onToggle={onToggle} reducedMotion={reducedMotion} />
      ))}
      {/* On top */}
      <Part size={[2.1, 1, 1.6]} bevel={0.03} position={[LOCKERS_X + 1.35, top + 0.5, -0.9]} material={kit.playerWood} />
      <Plant kind="pothos" seed={14} size={1.6} count={13} drop={2.4} pot={[0.6, 0.85, "#e3ddcf"]} position={[LOCKERS_X + 9.3, top, -0.5]} />
      <Row from={LOCKERS_X + 4} to={LOCKERS_X + 5.7} y={top} z={-0.9} height={1.35} depth={1} thickness={0.2} seed={41} />
    </>
  );
}

export default memo(Lockers);
