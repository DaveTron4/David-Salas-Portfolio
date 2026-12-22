import { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import { canvasTexture, noise } from "./art";
import Row from "./Books";
import Chair from "./Chair";
import { StarOrb, WallShelf } from "./Decor";
import { kit } from "./kit";
import { GlowLamp, TaskLamp } from "./Lamps";
import { DESK_LAMP, DESK_X, FLOOR_Y, SHELF_LAMP, WALL_Z } from "./layout";
import { drawMask } from "./likes";
import { mergeBoxes, mergeRods, type Box } from "./merge";
import Monitor from "./Monitor";
import Part, { Pressable } from "./Part";
import Plant from "./Plants";
import { posterTexture } from "./posters";
import { Book } from "./Props";
import Speaker from "./Speaker";

type Position = [number, number, number];

const HALF_W = 6.5;
const [BACK, FRONT] = [-2.25, 3.3];
const RISER_Y = 0.92;

function useTexture(create: () => THREE.Texture) {
  // Each drawing is a constant, so one texture per mounted object is enough.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const texture = useMemo(create, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** Walnut standing desk on black steel columns, with a riser along the back. The top is at y = 0. */
function Table() {
  const steel = useMemo(
    () =>
      mergeBoxes([
        ...[-1, 1].flatMap((side): Box[] => [
          { size: [0.95, 3.6, 0.62], at: [side * 4.7, -2.08, 0.5], bevel: 0.03 },
          { size: [0.78, 3.2, 0.46], at: [side * 4.7, -5.2, 0.5], bevel: 0.03 },
          { size: [0.85, 0.22, 5], at: [side * 4.7, FLOOR_Y + 0.12, 0.5], bevel: 0.05 },
          { size: [0.12, 0.84, 1.5], at: [side * 5.05, 0.42, -1.4], bevel: 0.01 },
          { size: [0.12, 0.84, 1.5], at: [side * 1.8, 0.42, -1.4], bevel: 0.01 },
        ]),
        { size: [9.4, 0.4, 0.5], at: [0, -0.5, 0.5] },
        { size: [10.3, 0.09, 1.7], at: [0, RISER_Y - 0.045, -1.4], bevel: 0.02 },
        // Height control under the front edge
        { size: [1.35, 0.26, 0.5], at: [4.6, -0.4, FRONT - 0.22], bevel: 0.04 },
      ]),
    [],
  );
  useEffect(() => () => steel.dispose(), [steel]);
  return (
    <>
      <Part size={[HALF_W * 2, 0.27, FRONT - BACK]} bevel={0.06} position={[0, -0.135, (FRONT + BACK) / 2]} material={kit.shelfWood} />
      <mesh geometry={steel} material={kit.blackSteel} castShadow receiveShadow />
      <mesh position={[4.35, -0.39, FRONT + 0.035]}>
        <planeGeometry args={[0.36, 0.1]} />
        <meshBasicMaterial color="#e9f3ff" />
      </mesh>
    </>
  );
}

const keyboardParts = () => {
  const keys: Box[] = [];
  const gap = 0.025;
  for (let row = 0; row < 5; row++) {
    const widths = row === 4 ? [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25] : [[1, 2], [1.5, 1.5], [1.75, 2.25], [2.25, 2.75]][row].flatMap((w, i) => (i ? [w] : [w, ...Array(12 - (row > 1 ? row - 1 : 0)).fill(1)]));
    const unit = (3.1 - gap * (widths.length - 1)) / widths.reduce((a, b) => a + b, 0);
    let x = -1.55;
    for (const width of widths) {
      keys.push({ size: [width * unit, 0.09, 0.185], at: [x + (width * unit) / 2, 0.15, -0.42 + row * 0.21], bevel: 0.025 });
      x += width * unit + gap;
    }
  }
  return { light: mergeBoxes(keys.filter((_, i) => i % 13 && i !== keys.length - 5)), dark: mergeBoxes(keys.filter((_, i) => !(i % 13 && i !== keys.length - 5))) };
};

/** Keyboard and mouse on a leather mat. */
function Input() {
  const keys = useMemo(keyboardParts, []);
  useEffect(() => () => Object.values(keys).forEach((g) => g.dispose()), [keys]);
  return (
    <>
      <Part size={[6.6, 0.03, 2.5]} bevel={0.012} position={[0.25, 0.015, 1.75]}>
        <meshStandardMaterial color="#3d4029" roughness={0.75} normalMap={kit.leatherNormal} normalScale={MAT_DEPTH} />
      </Part>
      <group position={[0, 0.03, 1.55]} rotation-x={0.05}>
        <Part size={[3.26, 0.13, 1.14]} bevel={0.04} position={[0, 0.07, 0]} material={kit.casingDark} />
        <mesh geometry={keys.light} castShadow receiveShadow>
          <meshStandardMaterial color="#d9d0be" roughness={0.6} />
        </mesh>
        <mesh geometry={keys.dark} castShadow receiveShadow>
          <meshStandardMaterial color="#c4502a" roughness={0.6} />
        </mesh>
      </group>
      <mesh position={[2.35, 0.03, 1.65]} scale={[0.31, 0.2, 0.52]} material={kit.blackPlastic} castShadow>
        <sphereGeometry args={[1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </>
  );
}
const MAT_DEPTH = new THREE.Vector2(0.4, 0.4);

const pageTexture = () =>
  canvasTexture(1024, 720, (g, w, h) => {
    g.fillStyle = "#efe7d3";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(70,90,130,.28)";
    for (let y = 90; y < h - 30; y += 38) g.fillRect(30, y, w - 60, 2);
    // Handwriting on the left, a sketch of boxes and arrows on the right
    g.strokeStyle = "#2a2f45";
    g.lineWidth = 4;
    g.lineJoin = "round";
    for (let row = 0; row < 11; row++) {
      g.beginPath();
      const end = 130 + ((row * 97) % 280);
      for (let x = 60; x < 60 + end; x += 7) g.lineTo(x, 80 + row * 38 - ((x * 13 + row * 31) % 17));
      g.stroke();
    }
    for (const [x, y] of [[600, 130], [830, 130], [715, 330]]) g.strokeRect(x, y, 130, 80);
    for (const [x, y, tx, ty] of [[730, 170, 822, 170], [665, 214, 740, 322], [895, 214, 820, 322]]) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(tx, ty);
      g.stroke();
    }
    const fold = g.createLinearGradient(w * 0.42, 0, w * 0.58, 0);
    fold.addColorStop(0, "rgba(60,40,20,0)");
    fold.addColorStop(0.5, "rgba(60,40,20,.5)");
    fold.addColorStop(1, "rgba(60,40,20,0)");
    g.fillStyle = fold;
    g.fillRect(0, 0, w, h);
    noise(g, w, h, 340, 240, 0.12);
  });

/** Open notebook with a pen across it. */
function Notebook({ position, turn }: { position: Position; turn: number }) {
  const pages = useTexture(pageTexture);
  const sheet = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(2.1, 1.45, 40, 1);
    const at = geometry.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const x = Math.abs(at.getX(i));
      at.setZ(i, 0.09 * Math.sin(Math.min(1, x / 0.42) * (Math.PI / 2)) - 0.045 * Math.max(0, x - 0.4));
    }
    geometry.computeVertexNormals();
    return geometry;
  }, []);
  useEffect(() => () => sheet.dispose(), [sheet]);
  return (
    <group position={position} rotation-y={turn}>
      <Part size={[2.2, 0.04, 1.54]} bevel={0.015} position={[0, 0.02, 0]} material={kit.vinyl} />
      <mesh geometry={sheet} position-y={0.045} rotation-x={-Math.PI / 2} castShadow receiveShadow>
        <meshStandardMaterial map={pages} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.62, 0.17, 0.25]} rotation={[0, 0.5, Math.PI / 2]} material={kit.blackPlastic} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 1.15, 16]} />
      </mesh>
    </group>
  );
}

const PENS = [["#1b1c1f", -0.1, 0.05, 0.1], ["#c4502a", 0.08, -0.06, -0.12], ["#d9b765", 0.02, 0.1, 0.04], ["#22527a", -0.05, -0.1, -0.05], ["#e9e2d2", 0.12, 0.05, 0.16]] as const;

function PenCup({ position }: { position: Position }) {
  return (
    <group position={position}>
      <mesh position-y={0.38} castShadow receiveShadow material={kit.vinyl}>
        <cylinderGeometry args={[0.27, 0.27, 0.76, 40, 1, true]} />
      </mesh>
      <mesh position-y={0.02} material={kit.blackPlastic}>
        <cylinderGeometry args={[0.27, 0.27, 0.04, 40]} />
      </mesh>
      <mesh position-y={0.76} rotation-x={Math.PI / 2} material={kit.blackSteel}>
        <torusGeometry args={[0.27, 0.018, 10, 48]} />
      </mesh>
      {PENS.map(([color, x, z, lean], i) => (
        <mesh key={color} position={[x + lean * 0.6, 0.66 + i * 0.02, z]} rotation-z={-lean} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 1.25, 12]} />
          <meshStandardMaterial color={color} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

const MUG = [[0, 0.03], [0.26, 0.03], [0.27, 0], [0.3, 0.03], [0.31, 0.68], [0.29, 0.7], [0.27, 0.68], [0.26, 0.1], [0, 0.08]].map(([x, y]) => new THREE.Vector2(x, y));

/** Coffee on a cork coaster. */
function Coffee({ position }: { position: Position }) {
  const glaze = <meshPhysicalMaterial color="#dcd3c0" map={kit.glazeMap} roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.2} side={THREE.DoubleSide} />;
  return (
    <group position={position} rotation-y={-0.5}>
      <mesh position-y={0.025} castShadow receiveShadow>
        <cylinderGeometry args={[0.46, 0.46, 0.05, 48]} />
        <meshStandardMaterial color="#a37b4d" roughness={0.95} normalMap={kit.clayNormal} />
      </mesh>
      <group position-y={0.05}>
        <mesh castShadow receiveShadow>
          <latheGeometry args={[MUG, 56]} />
          {glaze}
        </mesh>
        <mesh position={[0.32, 0.36, 0]} scale={[0.8, 1.1, 1]} castShadow>
          <torusGeometry args={[0.18, 0.042, 14, 40]} />
          {glaze}
        </mesh>
        <mesh position-y={0.58} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.268, 40]} />
          <meshPhysicalMaterial color="#1c0d06" roughness={0.1} />
        </mesh>
      </group>
    </group>
  );
}

/** Over-ear headphones on a stand. */
function Headphones({ position, turn }: { position: Position; turn: number }) {
  return (
    <group position={position} rotation-y={turn}>
      <mesh position-y={0.04} material={kit.blackSteel} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.52, 0.08, 56]} />
      </mesh>
      <mesh position-y={1} material={kit.blackSteel} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 1.9, 20]} />
      </mesh>
      <group position-y={1.1}>
        <mesh material={kit.vinyl} scale={[1, 1.12, 1.9]} castShadow>
          <torusGeometry args={[0.72, 0.05, 14, 64, Math.PI]} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.72, -0.22, 0]} rotation-z={Math.PI / 2 - side * 0.1}>
            <mesh material={kit.nickel} position-y={side * -0.1}>
              <cylinderGeometry args={[0.24, 0.24, 0.03, 40]} />
            </mesh>
            <mesh material={kit.blackPlastic} castShadow>
              <cylinderGeometry args={[0.35, 0.35, 0.17, 48]} />
            </mesh>
            <mesh position-y={side * 0.12} rotation-x={Math.PI / 2} material={kit.vinyl} castShadow>
              <torusGeometry args={[0.25, 0.1, 16, 48]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

const phoneScreen = (copied: boolean) =>
  canvasTexture(330, 700, (g, w, h) => {
    g.fillStyle = copied ? "#1c7a4a" : "#d9502f";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = "#fdf6e8";
    g.lineWidth = 20;
    g.lineJoin = g.lineCap = "round";
    const y = h * 0.42;
    g.beginPath();
    if (copied) [[80, y], [140, y + 62], [255, y - 72]].forEach(([x, py]) => g.lineTo(x, py));
    else {
      g.roundRect(62, y - 72, w - 124, 144, 14);
      g.moveTo(70, y - 62);
      g.lineTo(w / 2, y + 16);
      g.lineTo(w - 70, y - 62);
    }
    g.stroke();
    g.font = '700 66px "Barlow Condensed"';
    g.textAlign = "center";
    g.fillText(copied ? "COPIED" : "COPY", w / 2, h * 0.68);
    if (!copied) g.fillText("EMAIL", w / 2, h * 0.77);
  });

/** Phone on a stand. Pressing it copies David's address. */
function Phone({ position, turn, copied, onPress }: { position: Position; turn: number; copied: boolean; onPress: () => void }) {
  const idle = useTexture(() => phoneScreen(false));
  const done = useTexture(() => phoneScreen(true));
  return (
    <Pressable position={position} rotation-y={turn} scale={0.82} onPress={onPress}>
      <Part size={[0.75, 0.05, 0.75]} bevel={0.02} position={[0, 0.025, -0.1]} material={kit.nickel} />
      <Part size={[0.3, 0.95, 0.05]} bevel={0.02} position={[0, 0.47, -0.32]} rotation-x={-0.24} material={kit.nickel} />
      <group position={[0, 0.12, 0.02]} rotation-x={-0.24}>
        <Part size={[0.9, 1.84, 0.09]} bevel={0.04} position={[0, 0.92, 0]} material={kit.blackPlastic} />
        <mesh position={[0, 0.92, 0.047]}>
          <planeGeometry args={[0.82, 1.74]} />
          <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={copied ? done : idle} emissiveIntensity={0.85} roughness={0.2} />
        </mesh>
      </group>
    </Pressable>
  );
}

const MANGA = [
  { title: "BERSERK", count: 7, color: "#121214", ink: "#d8d2c4", accent: "#b3161a" },
  { title: "ONE PIECE", count: 5, color: "#e8e0cc", ink: "#1c2b52", accent: "#d9902a" },
];

/** Matching volumes, numbered along the bottom. */
function Manga({ x, set }: { x: number; set: (typeof MANGA)[number] }) {
  const { title, count, color, ink, accent } = set;
  const spines = useTexture(() =>
    canvasTexture(count * 96, 480, (g, w, h) => {
      for (let i = 0; i < count; i++) {
        const left = i * 96;
        g.fillStyle = color;
        g.fillRect(left, 0, 96, h);
        g.fillStyle = accent;
        g.fillRect(left, 0, 96, h * 0.09);
        g.fillRect(left, h * 0.76, 96, 6);
        g.save();
        g.translate(left + 50, h * 0.42);
        g.rotate(Math.PI / 2);
        g.fillStyle = ink;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = '700 64px "Barlow Condensed"';
        g.fillText(title, 0, 0, h * 0.6);
        g.restore();
        g.fillStyle = ink;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = '700 62px "Barlow Condensed"';
        g.fillText(String(i + 1), left + 48, h * 0.88);
        const round = g.createLinearGradient(left, 0, left + 96, 0);
        ["rgba(0,0,0,.55)", "rgba(255,255,255,.08)", "rgba(0,0,0,.5)"].forEach((c, k) => round.addColorStop(k / 2, c));
        g.fillStyle = round;
        g.fillRect(left, 0, 96, h);
      }
      noise(g, w, h, w / 2, h / 2, 0.12);
    }),
  );
  const width = count * 0.24;
  return (
    <group position={[x + width / 2, 0, 0.1]}>
      <Part size={[width, 1.2, 0.85]} bevel={0.01} position={[0, 0.6, 0]}>
        <meshStandardMaterial color={color} roughness={0.7} />
      </Part>
      <mesh position={[0, 0.6, 0.427]} receiveShadow>
        <planeGeometry args={[width, 1.2]} />
        <meshStandardMaterial map={spines} roughness={0.5} />
      </mesh>
    </group>
  );
}

/** Print leaning on the wall. */
function Leaning({ print, x, height, frame }: { print: Parameters<typeof posterTexture>[0]; x: number; height: number; frame: THREE.Material }) {
  const texture = useTexture(() => posterTexture(print));
  return (
    <group position={[x, 0, -0.38]} rotation-x={-0.1}>
      <Part size={[height * 0.75 + 0.12, height + 0.12, 0.06]} bevel={0.01} position={[0, height / 2 + 0.06, 0]} material={frame} />
      <mesh position={[0, height / 2 + 0.06, 0.032]} receiveShadow>
        <planeGeometry args={[height * 0.75, height]} />
        <meshStandardMaterial map={texture} roughness={0.7} />
      </mesh>
    </group>
  );
}

/** Big die-cut mask on the wall. */
function WallMask({ position, width }: { position: Position; width: number }) {
  const texture = useTexture(() =>
    canvasTexture(640, 840, (g, w) => {
      g.scale(w / 100, w / 100);
      drawMask(g);
    }),
  );
  return (
    <mesh position={position} rotation-z={0.06} castShadow receiveShadow>
      <planeGeometry args={[width, width * 1.3125]} />
      <meshStandardMaterial map={texture} alphaTest={0.5} roughness={0.6} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Film camera hanging from a peg by its strap. */
function Camera({ position }: { position: Position }) {
  const strap = useMemo(
    () => mergeRods([-1, 1].map((side) => ({ from: [0, 1.15, -0.2] as Position, to: [side * 0.58, 0.28, 0] as Position, r: 0.025 }))),
    [],
  );
  useEffect(() => () => strap.dispose(), [strap]);
  return (
    <group position={position}>
      <mesh position={[0, 1.15, -0.2]} rotation-x={Math.PI / 2} material={kit.brass} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.4, 20]} />
      </mesh>
      <mesh geometry={strap} material={kit.vinyl} castShadow />
      <Part size={[1.25, 0.72, 0.36]} bevel={0.06} material={kit.vinyl} />
      <Part size={[1.25, 0.18, 0.37]} bevel={0.05} position={[0, 0.32, 0]} material={kit.silver} />
      <Part size={[0.42, 0.2, 0.34]} bevel={0.04} position={[0, 0.45, 0]} material={kit.silver} />
      {([[0.33, 0.34, 0.2], [0.27, 0.3, 0.34]] as const).map(([r, back, z]) => (
        <mesh key={z} position={[0, -0.03, z]} rotation-x={Math.PI / 2} material={kit.blackPlastic} castShadow>
          <cylinderGeometry args={[r, r, back * 0.6, 40]} />
        </mesh>
      ))}
      <mesh position={[0, -0.03, 0.435]}>
        <circleGeometry args={[0.21, 40]} />
        <meshPhysicalMaterial color="#0d1226" roughness={0.05} clearcoat={1} />
      </mesh>
    </group>
  );
}

const PILE = [
  { title: "GINTAMA", colors: ["#d8dfe2", "#2b4a78"], size: [1.5, 0.2, 0.95], turn: 0.04 },
  { title: "EVANGELION", colors: ["#4a2a80", "#8be34c"], size: [1.4, 0.17, 0.9], turn: -0.05 },
] as const;

/** The setup: monitor on a riser between speakers, shelves above, chair in front. */
function Desk({ copied, onPhone }: { copied: boolean; onPhone: () => void }) {
  return (
    <group position-x={DESK_X}>
      <Table />
      <Monitor position={[0, RISER_Y, -1.3]} />
      <Speaker position={[-4.2, RISER_Y, -1.35]} turn={0.16} scale={1.18} />
      <Speaker position={[4.2, RISER_Y, -1.35]} turn={-0.16} scale={1.18} />
      {/* Closed laptop under the riser */}
      <Part size={[2.7, 0.1, 1.4]} bevel={0.03} position={[-3.4, 0.05, -1.2]} material={kit.casingDark} />

      <Input />
      <Notebook position={[-4.25, 0, 1.85]} turn={0.16} />
      <PenCup position={[-2.75, 0, 0.15]} />
      <Phone position={[3.05, 0, 0.75]} turn={-0.12} copied={copied} onPress={onPhone} />
      <Coffee position={[-5.75, 0, 2.35]} />
      <Headphones position={[4.75, 0, 1.7]} turn={-0.4} />
      <TaskLamp position={[DESK_LAMP.x - DESK_X, 0, DESK_LAMP.z]} />
      <Plant kind="monstera" seed={52} size={1.75} count={9} pot={[0.42, 0.62, "#b5583a"]} position={[-5.75, 0, -0.55]} />
      <Plant kind="pothos" seed={53} size={0.8} count={8} drop={0.5} pot={[0.32, 0.36, "#c98d5e"]} position={[-4.2, RISER_Y + 2.38, -1.35]} />

      <WallShelf x={-0.7} y={7.65} width={10.6}>
        {PILE.map(({ turn, ...book }, i) => (
          <group key={book.title} position={[-4, 0.1 + i * 0.19, 0.05]} rotation-y={turn}>
            <Book {...book} />
          </group>
        ))}
        <Plant kind="monstera" seed={57} size={1.35} count={9} pot={[0.36, 0.6, "#e3ddcf"]} position={[-4, 0.38, 0]} />
        <Leaning print="arches" x={-2.35} height={1.35} frame={kit.blackPlastic} />
        <Plant kind="pothos" seed={58} size={1.3} count={15} drop={1.5} pot={[0.42, 0.6, "#b5583a"]} position={[-0.5, 0, 0.1]} />
        <GlowLamp position={[SHELF_LAMP.x - DESK_X + 0.7, 0, 0]} />
        <Leaning print="hills" x={2.5} height={1.85} frame={kit.playerWood} />
        <Plant kind="monstera" seed={59} size={1.35} count={10} pot={[0.38, 0.55, "#8d8a83"]} position={[4.1, 0, 0.05]} />
      </WallShelf>
      <WallShelf x={-1.7} y={5.5} width={8.4}>
        <Row from={-3.9} to={-2.35} y={0} z={-0.05} height={1.35} depth={0.9} thickness={0.2} seed={73} />
        <Manga x={-2} set={MANGA[0]} />
        <Manga x={-0.2} set={MANGA[1]} />
        <StarOrb position={[1.55, 0, 0.1]} />
        <Plant kind="monstera" seed={61} size={1.15} count={9} pot={[0.36, 0.52, "#e3ddcf"]} position={[3.05, 0, 0]} />
      </WallShelf>
      <WallMask position={[4.45, 5.75, WALL_Z + 0.09]} width={1.9} />
      <WallShelf x={7.1} y={6.1} width={2}>
        <Plant kind="pothos" seed={64} size={1.35} count={16} drop={2.4} pot={[0.46, 0.65, "#e3ddcf"]} position={[0, 0, 0.05]} />
      </WallShelf>
      <Camera position={[7.1, 2.3, WALL_Z + 0.4]} />

      <Chair x={-1.3} z={5.6} turn={0.2} />
      <Plant kind="snake" seed={19} size={3.2} count={15} pot={[0.75, 1.3, "#d9d2c3"]} position={[-7.6, FLOOR_Y, -0.9]} />
    </group>
  );
}

export default memo(Desk);
