import { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTexture, noise } from "./art";
import { Library } from "./Books";
import Chair from "./Chair";
import { Cord, Outlet } from "./Cords";
import Framed from "./Framed";
import Keyboard from "./Keyboard";
import { kit } from "./kit";
import { ChromeLamp, MiniLamp } from "./Lamps";
import { DESK_HALF, DESK_LAMP, DESK_LAMP_BULB, DESK_X, FLOOR_Y, plugAt, ROOM_RIGHT, SHELF_LIGHT } from "./layout";
import { lineUp, type Placed } from "./library";
import { time } from "./life";
import { mergeBoxes, mergeRods, type Box } from "./merge";
import Monitor from "./Monitor";
import { Thing } from "./Objects";
import Part from "./Part";
import Potted from "./Plants";
import { LadderShelves } from "./Shelves";
import Speaker from "./Speaker";

type Position = [number, number, number];

const HALF_W = DESK_HALF;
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
          { size: [0.95, 3.6, 0.62], at: [side * 5.7, -2.08, 0.5], bevel: 0.03 },
          { size: [0.78, 3.2, 0.46], at: [side * 5.7, -5.2, 0.5], bevel: 0.03 },
          { size: [0.85, 0.22, 5], at: [side * 5.7, FLOOR_Y + 0.12, 0.5], bevel: 0.05 },
          { size: [0.12, 0.84, 1.5], at: [side * 5.05, 0.42, -1.4], bevel: 0.01 },
          { size: [0.12, 0.84, 1.5], at: [side * 1.8, 0.42, -1.4], bevel: 0.01 },
        ]),
        { size: [11.4, 0.4, 0.5], at: [0, -0.5, 0.5] },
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

/** Desk mat with the keyboard and mouse. */
function Input() {
  return (
    <>
      <Part size={[7, 0.03, 2.75]} bevel={0.012} position={[0.3, 0.015, 1.78]}>
        <meshStandardMaterial color="#33383a" roughness={0.75} normalMap={kit.leatherNormal} normalScale={MAT_DEPTH} />
      </Part>
      <Keyboard position={[-0.35, 0.03, 1.75]} />
      <mesh position={[2.45, 0.03, 1.75]} scale={[0.31, 0.2, 0.55]} castShadow>
        <sphereGeometry args={[1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#e6ddc6" roughness={0.45} clearcoat={0.3} />
      </mesh>
      <mesh position={[2.45, 0.225, 1.5]} rotation-z={Math.PI / 2} material={kit.casingDark}>
        <cylinderGeometry args={[0.055, 0.055, 0.05, 20]} />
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

const mugShape = [[0, 0.03], [0.36, 0.03], [0.38, 0], [0.42, 0.03], [0.43, 0.92], [0.405, 0.95], [0.38, 0.92], [0.37, 0.1], [0, 0.08]].map(([x, y]) => new THREE.Vector2(x, y));
/** Its picture runs evenly from the foot to the lip. */
const mugGeometry = () => {
  const geometry = new THREE.LatheGeometry(mugShape, 64);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / 0.95);
  return geometry;
};

const mugTexture = () =>
  canvasTexture(1024, 256, (g, w, h) => {
    g.fillStyle = "#1f49c9";
    g.fillRect(0, 0, w, h);
    // Two rows of flowers, round once wrapped: the mug is 2.7 around and 0.95 tall
    const [sx, sy] = [w / 2.7, h / 0.95];
    for (let i = 0; i < 10; i++) {
      g.save();
      g.translate(((i + 0.5) * w) / 10, h * (i % 2 ? 0.71 : 0.33));
      g.scale(sx, sy);
      g.fillStyle = "#ffcf2e";
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        g.beginPath();
        g.arc(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.075, 0, 7);
        g.fill();
      }
      g.fillStyle = "#ff5a36";
      g.beginPath();
      g.arc(0, 0, 0.062, 0, 7);
      g.fill();
      g.restore();
    }
  });

/** Wisps rising from something hot. */
const STEAM = {
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    varying vec2 vUv;
    uniform float uTime;
    void main() {
      float y = vUv.y;
      float x = vUv.x - 0.5 + (sin(y * 7.0 - uTime * 1.3) * 0.12 + sin(y * 13.0 - uTime * 2.1) * 0.05) * y;
      float wisp = exp(-pow(abs(x) / (0.05 + y * 0.1), 2.0)) + 0.6 * exp(-pow(abs(x + 0.14 * y - 0.05) / (0.04 + y * 0.08), 2.0));
      float fade = smoothstep(0.0, 0.18, y) * pow(1.0 - y, 1.6);
      gl_FragColor = vec4(vec3(1.0, 0.9, 0.78), wisp * fade * 0.16);
    }`,
};

/** Painted mug of coffee on a cork coaster, still steaming. */
function Coffee({ position }: { position: Position }) {
  const flowers = useTexture(mugTexture);
  const body = useMemo(mugGeometry, []);
  useEffect(() => () => body.dispose(), [body]);
  const uniforms = useMemo(() => ({ uTime: time }), []);
  return (
    <group position={position} rotation-y={-0.5}>
      <mesh position-y={0.025} castShadow receiveShadow>
        <cylinderGeometry args={[0.56, 0.56, 0.05, 48]} />
        <meshStandardMaterial color="#a37b4d" roughness={0.95} normalMap={kit.clayNormal} />
      </mesh>
      <group position-y={0.05}>
        <mesh geometry={body} castShadow receiveShadow>
          <meshPhysicalMaterial map={flowers} roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.12} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.44, 0.48, 0]} scale={[0.8, 1.1, 1]} castShadow>
          <torusGeometry args={[0.24, 0.055, 14, 40]} />
          <meshPhysicalMaterial color="#ffcf2e" roughness={0.25} clearcoat={0.8} />
        </mesh>
        <mesh position-y={0.8} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.375, 40]} />
          <meshPhysicalMaterial color="#1c0d06" roughness={0.1} />
        </mesh>
        <mesh position-y={1.75} rotation-y={0.5} renderOrder={3}>
          <planeGeometry args={[1, 1.9]} />
          <shaderMaterial {...STEAM} uniforms={uniforms} transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

/** Aluminum over-ear headphones hanging on a steel post with a walnut foot. */
function Headphones({ position, turn }: { position: Position; turn: number }) {
  const { band, forks, cups } = useMemo(() => {
    const bow = new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => {
      const a = Math.PI * (i / 20);
      return new THREE.Vector3(-Math.cos(a) * 0.82, Math.sin(a) * 0.72, 0);
    }));
    const tube = new THREE.TubeGeometry(bow, 60, 0.05, 14);
    // Knitted canopy: the same bow, wide and thin
    const canopy = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bow.getPoints(40).slice(9, 32).map((p) => p.multiplyScalar(0.93))), 40, 0.075, 12);
    const at = canopy.attributes.position;
    for (let i = 0; i < at.count; i++) at.setZ(i, at.getZ(i) * 3.4);
    canopy.computeVertexNormals();
    // Rounded oval cup, thicker in the middle
    const cup = new THREE.SphereGeometry(1, 56, 36);
    const p = cup.attributes.position;
    const power = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, power(p.getX(i), 0.72) * 0.19, power(p.getY(i), 0.82) * 0.53, power(p.getZ(i), 0.82) * 0.43);
    cup.computeVertexNormals();
    return {
      band: [tube, canopy],
      forks: mergeRods([-1, 1].map((side) => ({ from: [side * 0.82, 0.05, 0] as Position, to: [side * 0.87, -0.42, 0] as Position, r: 0.032 })), 14),
      cups: cup,
    };
  }, []);
  useEffect(() => () => [...band, forks, cups].forEach((g) => g.dispose()), [band, forks, cups]);
  return (
    <group position={position} rotation-y={turn}>
      <mesh position-y={0.09} material={kit.playerWood} castShadow receiveShadow>
        <cylinderGeometry args={[0.72, 0.76, 0.18, 64]} />
      </mesh>
      <Part size={[0.2, 2.75, 0.11]} bevel={0.02} position={[0, 1.5, -0.12]} material={kit.nickel} />
      <Part size={[0.42, 0.1, 0.62]} bevel={0.045} position={[0, 2.84, 0.06]} material={kit.playerWood} />
      <group position-y={2.17}>
        <mesh geometry={band[0]} material={kit.nickel} castShadow />
        <mesh geometry={band[1]} castShadow>
          <meshStandardMaterial color="#26282c" roughness={0.95} normalMap={kit.leatherNormal} />
        </mesh>
        <mesh geometry={forks} material={kit.polished} castShadow />
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.88, -0.85, 0]} rotation-z={side * 0.09}>
            <mesh geometry={cups} castShadow>
              <meshPhysicalMaterial color="#c9553d" metalness={0.75} roughness={0.38} />
            </mesh>
            {/* Knit cushion on the inside */}
            <mesh position-x={-side * 0.17} rotation-y={Math.PI / 2} scale={[0.8, 1, 1]} castShadow>
              <torusGeometry args={[0.36, 0.13, 18, 56]} />
              <meshStandardMaterial color="#2b2d31" roughness={0.95} normalMap={kit.leatherNormal} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

const PC: [number, number, number] = [2.15, 4.5, 4.3];

/** PC tower: walnut strips over a mesh front, glass on the side facing the chair. */
function Computer({ position }: { position: Position }) {
  const { slats, steel, rings } = useMemo(() => {
    const [w, h, d] = PC;
    const count = 11;
    const step = (w - 0.3) / count;
    return {
      slats: mergeBoxes(Array.from({ length: count }, (_, i): Box => ({ size: [step * 0.62, h - 0.62, 0.14], at: [-w / 2 + 0.15 + (i + 0.5) * step, h / 2 + 0.05, d / 2 + 0.05], bevel: 0.025 }))),
      steel: mergeBoxes([
        ...[-1, 1].flatMap((x) => [-1, 1].map((z): Box => ({ size: [0.3, 0.14, 0.5], at: [x * 0.8, 0.07, z * 1.65], bevel: 0.03 }))),
        { size: [w, 0.12, d], at: [0, 0.2, 0], bevel: 0.03 },
        { size: [w, 0.12, d], at: [0, h - 0.06, 0], bevel: 0.03 },
        { size: [w, h - 0.2, 0.1], at: [0, h / 2 + 0.05, d / 2 - 0.08], bevel: 0.03 },
        { size: [w, h - 0.2, 0.1], at: [0, h / 2 + 0.05, -d / 2 + 0.05], bevel: 0.03 },
        { size: [0.06, h - 0.2, d], at: [w / 2 - 0.03, h / 2 + 0.05, 0], bevel: 0.01 },
        // Board, graphics card and power supply behind the glass
        { size: [0.08, h - 0.6, d - 0.5], at: [w / 2 - 0.25, h / 2 + 0.1, -0.1], bevel: 0.01 },
        { size: [1.2, 0.42, 2.7], at: [0.2, 1.75, -0.55], bevel: 0.05 },
        { size: [w - 0.1, 0.85, d - 0.3], at: [0, 0.7, 0], bevel: 0.02 },
      ]),
      rings: mergeGeometries([[2.95, -0.75, 0.42], [2.2, 1.5, 0.5], [3.4, 1.5, 0.5]].map(([y, z, r]) => new THREE.TorusGeometry(r, 0.035, 10, 48).rotateY(Math.PI / 2).translate(y === 2.95 ? 0.35 : -0.2, y, z))),
    };
  }, []);
  useEffect(() => () => [slats, steel, rings].forEach((g) => g.dispose()), [slats, steel, rings]);
  return (
    <group position={position}>
      <mesh geometry={steel} material={kit.blackSteel} castShadow receiveShadow />
      <mesh geometry={slats} material={kit.slatWood} castShadow receiveShadow />
      <mesh geometry={rings}>
        <meshBasicMaterial color={[2.2, 0.85, 0.28]} />
      </mesh>
      <mesh position={[-PC[0] / 2 - 0.005, PC[1] / 2 + 0.05, 0]} rotation-y={-Math.PI / 2} material={kit.glass}>
        <planeGeometry args={[PC[2] - 0.05, PC[1] - 0.3]} />
      </mesh>
      {/* Power button and ports along the top edge */}
      <mesh position={[0.72, PC[1] + 0.005, PC[2] / 2 - 0.3]} material={kit.brass}>
        <cylinderGeometry args={[0.09, 0.09, 0.03, 32]} />
      </mesh>
      {[0.42, 0.18].map((x) => (
        <Part key={x} size={[0.15, 0.012, 0.07]} bevel={0.003} position={[x, PC[1] + 0.003, PC[2] / 2 - 0.3]} material={kit.interior} />
      ))}
    </group>
  );
}

/* Shelves over the desk */
const LADDERS = [-7.3, -3.1, 1.3, 5.7];
const [LOW, HIGH] = [6.15, 8.95];
const BOARDS = [
  { from: LADDERS[0], to: LADDERS[1], y: LOW },
  { from: LADDERS[0], to: LADDERS[1], y: HIGH },
  { from: LADDERS[1], to: LADDERS[2], y: 7.45 },
  { from: LADDERS[2], to: LADDERS[3], y: LOW },
  { from: LADDERS[2], to: LADDERS[3], y: HIGH },
];
const vols = (id: string, numbers: number[]) => numbers.map((n) => `${id}-${n}`);
const SHELVED: Placed[] = [
  ...lineUp([...vols("evangelion", [1, 2, 3, 9, 10, 11, 13, 14]), ...vols("berserk", [1, 2, 3, 6, 8, 11, 12])], -7.12, LOW, 1.05),
  ...lineUp(vols("dragonball", [1, 3, 4, 6, 7, 9, 11, 12]), 1.5, LOW, 1.05),
  ...lineUp(["katabasis", "babel", "yellowface"], -4.75, HIGH, 0.95),
  { id: "berserk-1", at: [4.55, HIGH, 0.6], pose: "front", back: 0.14 },
];
/** Outlet under the desk. */
const SOCKET = [DESK_X - 3.4, -4.4] as const;

/** The setup: monitor on a riser between speakers, shelves above, chair in front, and the end of the room. */
function Desk() {
  return (
    <>
    <group position-x={DESK_X}>
      <Table />
      <Monitor position={[0, RISER_Y, -1.3]} />
      <Speaker position={[-4.2, RISER_Y, -1.35]} turn={0.16} scale={1.12} />
      <Speaker position={[4.2, RISER_Y, -1.35]} turn={-0.16} scale={1.12} />
      {/* Closed laptop under the riser */}
      <Part size={[2.7, 0.1, 1.4]} bevel={0.03} position={[-3.4, 0.05, -1.2]} material={kit.casingDark} />
      <Computer position={[6.45, 0, 0]} />

      <Input />
      <Notebook position={[-5.35, 0, 1.95]} turn={0.16} />
      <PenCup position={[-3.35, 0, 0.2]} />
      <Coffee position={[-3.55, 0, 1.75]} />
      <Headphones position={[4.35, 0, 1.35]} turn={-0.35} />
      <ChromeLamp position={[DESK_LAMP.x - DESK_X, 0, DESK_LAMP.z]} head={DESK_LAMP_BULB.clone().sub(DESK_LAMP).toArray()} />
      <Potted pot={{ kind: "bowl", color: "#e8dcc0", second: "#e8dcc0" }} r={0.42} grow={{ model: "haworthia", size: 0.95 }} position={[3.15, 0, 0.35]} />

      <LadderShelves ladders={LADDERS} bottom={5.5} top={11.6} boards={BOARDS}>
        <Library books={SHELVED} />
        <Potted pot={{ kind: "round", color: "#c07a18" }} r={0.52} grow={{ vine: 2.3, seed: 58, count: 13 }} position={[-3.75, LOW, 1]} />
        <Potted pot={{ kind: "painted", color: "#efe6d2", second: "#ffffff", pattern: "terrazzo" }} r={0.62} grow={{ model: "alocasia", size: 0.3 }} position={[-6.2, HIGH, 1]} />
        <Potted pot={{ kind: "dino", color: "#7fa84f", second: "#161411" }} r={0.66} grow={{ model: "calatheasmall", size: 0.42, turn: 1 }} position={[-1.95, 7.45, 1]} rotation-y={0.25} />
        <Framed art="desk1" position={[0.3, 7.45 + 1.02, 0.5]} height={1.6} tilt={0.12} />
        <Potted pot={{ kind: "goblet", color: "#7a1f3b" }} r={0.62} grow={{ model: "fern", size: 0.27, turn: 1 }} position={[2.4, HIGH, 1]} />
        <Thing model="jar" position={[4.75, LOW, 0.9]} scale={0.55} />
        <MiniLamp position={[SHELF_LIGHT.x - DESK_X - 0.4, HIGH - 0.88, 1.05]} color="#d2456b" />
      </LadderShelves>

      <Cord points={[[DESK_LAMP.x - DESK_X, 0.05, DESK_LAMP.z - 0.75], [DESK_LAMP.x - DESK_X + 0.2, 0.04, -2.1], [DESK_LAMP.x - DESK_X + 0.4, -0.5, -2.32], [-4.6, -3.2, -2.3], plugAt(SOCKET[0] - DESK_X, SOCKET[1])]} />
      <Cord points={[[5.6, 0.7, -2.2], [5.4, -0.4, -2.33], [3, -2.6, -2.3], [-1.6, -3.7, -2.25], plugAt(SOCKET[0] - DESK_X, SOCKET[1], true)]} />
      <Outlet x={SOCKET[0] - DESK_X} y={SOCKET[1]} plugs={["#15130f", "#15130f"]} />

      <Chair x={-1.3} z={5.6} turn={0.2} />
    </group>
    <Framed art="desk2" position={[ROOM_RIGHT - 0.07, 5.8, 2.6]} height={3.3} turn={-Math.PI / 2} frame="wood" />
    </>
  );
}

export default memo(Desk);
