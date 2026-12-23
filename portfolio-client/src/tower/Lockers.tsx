import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { plateTexture } from "./art";
import Row, { Library } from "./Books";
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
import { findBook, sizeOf, type Placed } from "./library";
import { LIKES } from "./likes";
import Notes from "./Notes";
import Part, { BackTo, Pressable } from "./Part";
import Prop from "./Props";
import { stickerSheet, type Magnet, type Stickers } from "./stickers";
import { logosOf } from "./toolIcons";

const DOOR_W = LOCKER_W - 0.14;
const DOOR_H = LOCKER_H - 0.14;
/** Nearly flat against the next locker, so the notes inside face the viewer. */
const SWING = 2.78;
const PROP_Y = -0.75;
const TOP_SHELF_Y = 1.45;
const BANK_W = LOCKER_COLUMNS * LOCKER_W;
const BANK_H = LOCKER_H * 2;

/** Slots pressed into the door: six at the top, five at the bottom. */
const SLOTS = [...Array.from({ length: 6 }, (_, i) => DOOR_H / 2 - 0.5 - i * 0.17), ...Array.from({ length: 5 }, (_, i) => -DOOR_H / 2 + 0.45 + i * 0.17)];
const HANDLE = { x: DOOR_W / 2 - 0.3, y: -0.15 };
const PLATE_Y = DOOR_H / 2 - 1.72;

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
      ...[-1, 0, 1].map((k): Box => ({ size: [0.07, 0.42, 0.07], at: [-DOOR_W / 2 - 0.012, k * 2.2, 0.012], bevel: 0.03 })),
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

/** Shares every sticker out once: each tool goes on the first door that needs it, the likes and photos are dealt around. */
const { doors, side } = (() => {
  const used = new Set<string>();
  const fresh = (names: string[]) => names.flatMap(logosOf).filter((logo) => !used.has(logo) && used.add(logo));
  const doors: Stickers[] = jobs.map(({ technologies }, i) => ({ logos: fresh(technologies), likes: [], photos: [i] }));
  const side: Stickers = { logos: fresh(skills.flatMap(({ items }) => items)), likes: [] };
  // Doors with few logos get the most
  LIKES.forEach((_, i) => {
    const total = ({ logos, likes = [] }: Stickers) => logos.length + likes.length * 1.4;
    const emptiest = doors.reduce((least, door) => (total(door) < total(least) ? door : least));
    emptiest.likes!.push(i);
  });
  // A few of the other logos fill up the emptier doors
  for (const door of doors) while (door.logos.length + door.likes!.length < 5 && side.logos.length > 8) door.logos.push(side.logos.shift()!);
  return { doors, side };
})();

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
  const notes = useRef<THREE.Group>(null!);
  const t = useRef(0);
  const parts = getDoorParts();
  const { texture: stickers, magnets } = useMemo(
    () =>
      stickerSheet({
        w: DOOR_W,
        h: DOOR_H,
        stickers: doors[index],
        seed: index + 3,
        scale: 170,
        avoid: [
          { x: DOOR_W / 2 - 0.72, y: 0.25, w: 1.44, h: 1.15 },
          { x: DOOR_W / 2 - 0.88, y: DOOR_H / 2 - PLATE_Y - 0.26, w: 1.76, h: 0.52 },
          { x: DOOR_W - 0.58, y: DOOR_H / 2 - HANDLE.y - 0.62, w: 0.58, h: 1.24 },
          { x: DOOR_W / 2 - 0.72, y: DOOR_H - 1.25, w: 1.44, h: 0.95 },
        ],
      }),
    [index],
  );
  // The notes are written the first time a door opens, then kept.
  const [opened, setOpened] = useState(false);
  if (open && !opened) setOpened(true);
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
    notes.current.visible = t.current > 0;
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
        <group position={[0.02, PROP_Y, -0.95]} scale={2}>
          <Prop name={job.prop} />
        </group>
        <Library books={PILES[index % PILES.length]} />
        <Row from={-inside} to={inside - 1.1} y={-LOCKER_H / 2 + 0.05} z={-1.4} height={1.75} depth={1.5} thickness={0.16} seed={index + 50} />
        <Part size={[0.95, 0.7, 1]} bevel={0.05} position={[0.85, -LOCKER_H / 2 + 0.4, -1.1]} material={index % 2 ? kit.lockerBlue : kit.playerWood} />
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
          <mesh position-z={0.03} receiveShadow>
            <planeGeometry args={[DOOR_W, DOOR_H]} />
            <meshStandardMaterial map={stickers} transparent roughness={0.45} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
          <group position-z={0.02}>
            <Magnets magnets={magnets} w={DOOR_W} h={DOOR_H} />
          </group>
          {/* Inside of the door: the job, on sticky notes */}
          <group ref={notes} rotation-y={Math.PI} position-z={-0.03} visible={false}>
            <mesh receiveShadow>
              <planeGeometry args={[DOOR_W - 0.16, DOOR_H - 0.1]} />
              <meshStandardMaterial color="#6d6a63" roughness={0.6} metalness={0.15} />
            </mesh>
            {opened && <Notes job={job} w={DOOR_W - 0.2} h={DOOR_H - 0.3} />}
          </group>
        </Pressable>
      </group>
    </group>
  );
}

/** Real books lying on the top shelf of each locker, from the bottom of the pile. */
const SHELVED = [
  ["pragmatic", "clean-code"],
  ["evangelion-1", "evangelion-2", "evangelion-3", "evangelion-9", "evangelion-10"],
  ["grokking", "design-things"],
  ["dragonball-1", "dragonball-3", "dragonball-4", "dragonball-6"],
  ["berserk-1", "berserk-2", "berserk-3", "berserk-6", "berserk-8"],
  ["babel", "katabasis"],
];
const PILES = SHELVED.map((ids) => {
  let y = TOP_SHELF_Y;
  return ids.map((id, i): Placed => {
    const at: Placed["at"] = [-0.1, y, -1.1];
    y += sizeOf(findBook(id))[2];
    return { id, at, pose: "flat", turn: Math.PI / 2 + (((i * 5) % 3) - 1) * 0.05 };
  });
});


/** The end panel that faces the music station holds the logos no door has. */
function SidePanel() {
  const [w, h] = [LOCKER_D - 0.1, BANK_H - 0.2];
  const { texture, magnets } = useMemo(() => stickerSheet({ w, h, stickers: side, seed: 77, scale: 120 }), [w, h]);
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

/** Sheet of air in front of the bank with an opening for the open locker. Clicking it closes the locker. */
function Backdrop({ openJob, onBack }: { openJob: number | null; onBack: () => void }) {
  const geometry = useMemo(() => {
    if (openJob === null) return null;
    const { x, y } = LOCKER_CELLS[openJob];
    const sheet = new THREE.Shape([[-60, -40], [90, -40], [90, 50], [-60, 50]].map(([px, py]) => new THREE.Vector2(px, py)));
    // The hinge side is wider: the door starts behind the sheet there
    const [left, right, low, high] = [x - LOCKER_W / 2 - 0.75, x + LOCKER_W / 2, y - LOCKER_H / 2, y + LOCKER_H / 2];
    sheet.holes.push(new THREE.Path([[left, low], [left, high], [right, high], [right, low]].map(([px, py]) => new THREE.Vector2(px, py))));
    return new THREE.ShapeGeometry(sheet);
  }, [openJob]);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  return geometry && <BackTo geometry={geometry} position-z={LOCKER_FRONT + 0.3} onBack={onBack} />;
}

function Lockers({
  openJob,
  onToggle,
  onBack,
  reducedMotion,
}: {
  openJob: number | null;
  onBack: () => void;
  onToggle: (i: number) => void;
  reducedMotion: boolean;
}) {
  const lamp = useRef<THREE.PointLight>(null!);
  const middle = FLOOR_Y + LOCKER_BASE + LOCKER_H;

  // One lamp serves all lockers: adding lights on the fly would recompile every material.
  useFrame(({ invalidate }, delta) => {
    const target = openJob === null ? 0 : 13;
    if (openJob !== null) lamp.current.position.copy(LOCKER_CELLS[openJob]).add(new THREE.Vector3(-0.5, 0.9, 2.1));
    if (lamp.current.intensity === target) return;
    lamp.current.intensity = approach(lamp.current.intensity, target, frameStep(delta, reducedMotion) * 16);
    invalidate();
  });

  return (
    <>
      <pointLight ref={lamp} color="#ffd9a6" intensity={0} distance={7} decay={1.7} />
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
      <Backdrop openJob={openJob} onBack={onBack} />
    </>
  );
}

export default memo(Lockers);
