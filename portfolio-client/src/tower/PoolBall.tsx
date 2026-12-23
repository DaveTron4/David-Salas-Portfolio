import { useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTexture } from "./art";
import { kit } from "./kit";
import { mergeRods } from "./merge";
import { blob, halves, outline } from "./toys";

/* Glazed pool balls in suits, holding pens in their heads. */

type Position = [number, number, number];

/** Middle and radius of the ball, and the height where it is cut open. */
const BALL = { y: 0.95, r: 0.46, open: 1.3 };
const TORSO = { wide: 0.38, low: 0.14, high: 0.64 };

function build() {
  const cut = Math.asin((BALL.open - BALL.y) / BALL.r);
  const ball = Array.from({ length: 33 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 32) * (cut + Math.PI / 2);
    return new THREE.Vector2(Math.max(0, Math.cos(a) * BALL.r), BALL.y + Math.sin(a) * BALL.r);
  });
  const lip = ball[ball.length - 1].x;
  return {
    ball: halves(ball, { wide: BALL.r, low: BALL.y - BALL.r, high: BALL.y + BALL.r }),
    torso: halves(outline([[0, 0.15], [0.3, 0.15], [0.365, 0.19], [0.37, 0.3], [0.33, 0.44], [0.24, 0.57], [0, 0.63]]), { ...TORSO, flat: 0.86 }),
    rim: new THREE.TorusGeometry(lip - 0.01, 0.028, 14, 56).rotateX(Math.PI / 2).translate(0, BALL.open, 0),
    inside: new THREE.LatheGeometry([[lip - 0.02, BALL.open], [lip - 0.035, 0.95], [0, 0.9]].map(([r, y]) => new THREE.Vector2(r, y)), 40),
    arms: mergeGeometries([-1, 1].flatMap((s) => [blob([s * 0.375, 0.39, 0.03], [0.1, 0.17, 0.125], [0, 0, s * 0.38]), blob([s * 0.445, 0.215, 0.07], [0.078, 0.075, 0.09])])),
    // Trousers bunched up over the shoes
    legs: mergeGeometries([-1, 1].flatMap((s) => [0.05, 0.105, 0.16].map((y, i) => blob([s * 0.165, y, 0.03 - i * 0.012], [0.185 - i * 0.008, 0.055, 0.215 - i * 0.015])))),
  };
}
let shared: ReturnType<typeof build> | undefined;

const ballTexture = (color: string, number: number) =>
  canvasTexture(512, 512, (g, w) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, w);
    const s = w / (BALL.r * 2);
    g.beginPath();
    g.arc(w / 2, w / 2 + 0.03 * s, 0.272 * s, 0, 7);
    g.fillStyle = "#f6f3ea";
    g.fill();
    g.fillStyle = g.strokeStyle = "#0d0d0f";
    // Fattened, like the raised numbers on the real ones
    g.lineWidth = 15;
    g.lineJoin = "round";
    g.font = `700 ${number > 9 ? 205 : 240}px "Barlow Condensed"`;
    g.letterSpacing = number > 9 ? "14px" : "0px";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.strokeText(String(number), w / 2 + (number > 9 ? 7 : 0), w / 2 + 0.05 * s);
    g.fillText(String(number), w / 2 + (number > 9 ? 7 : 0), w / 2 + 0.05 * s);
  });

const suitTexture = (color: string, seam: string, shirt: string, tie: string) =>
  canvasTexture(512, 336, (g, w, h) => {
    const at = (x: number, y: number): [number, number] => [w / 2 + (x / (TORSO.wide * 2)) * w, h - ((y - TORSO.low) / (TORSO.high - TORSO.low)) * h];
    const shape = (fill: string, points: number[][]) => {
      g.beginPath();
      points.forEach(([x, y]) => g.lineTo(...at(x, y)));
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    };
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    shape(shirt, [[-0.17, 0.64], [0.17, 0.64], [0, 0.32]]);
    shape(tie, [[-0.032, 0.53], [0.032, 0.53], [0.022, 0.49], [0.042, 0.4], [0, 0.345], [-0.042, 0.4], [-0.022, 0.49]]);
    g.strokeStyle = seam;
    g.lineWidth = 5;
    g.lineJoin = g.lineCap = "round";
    // Lapels, then the front edge below them
    for (const s of [-1, 1]) {
      g.beginPath();
      for (const [x, y] of [[0.17, 0.64], [0.24, 0.47], [0.19, 0.45], [0.2, 0.41], [0.015, 0.31], [0.17, 0.64]]) g.lineTo(...at(s * x, y));
      g.fillStyle = color;
      g.fill();
      g.stroke();
    }
    g.beginPath();
    g.moveTo(...at(0.015, 0.31));
    g.quadraticCurveTo(...at(0.02, 0.22), ...at(0.07, 0.14));
    g.stroke();
    g.beginPath();
    g.arc(...at(-0.03, 0.265), 9, 0, 7);
    g.stroke();
  });

const SUITS = {
  8: { color: "#0e0e10", seam: "#3a3a40", shirt: "#0e0e10", tie: "#e8b21e", rim: "#0e0e10" },
  15: { color: "#6d0d18", seam: "#35040a", shirt: "#f4efe6", tie: "#1d2c5c", rim: "#f4efe6" },
};

function PoolBall({ number, children, ...props }: { number: keyof typeof SUITS; children: ReactNode; position: Position; "rotation-y": number; scale: number }) {
  const parts = (shared ??= build());
  const { ball, suit, glaze, rim } = useMemo(() => {
    const { color, seam, shirt, tie, rim } = SUITS[number];
    const gloss = { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 };
    return {
      ball: new THREE.MeshPhysicalMaterial({ map: ballTexture(color, number), ...gloss }),
      suit: new THREE.MeshPhysicalMaterial({ map: suitTexture(color, seam, shirt, tie), ...gloss }),
      glaze: new THREE.MeshPhysicalMaterial({ color, ...gloss }),
      rim: new THREE.MeshPhysicalMaterial({ color: rim, ...gloss }),
    };
  }, [number]);
  useEffect(
    () => () =>
      [ball, suit, glaze, rim].forEach((material) => {
        material.map?.dispose();
        material.dispose();
      }),
    [ball, suit, glaze, rim],
  );
  return (
    <group {...props}>
      <mesh geometry={parts.ball.front} material={ball} castShadow receiveShadow />
      <mesh geometry={parts.torso.front} material={suit} castShadow receiveShadow />
      {[parts.ball.back, parts.torso.back, parts.arms].map((geometry, i) => (
        <mesh key={i} geometry={geometry} material={glaze} castShadow receiveShadow />
      ))}
      <mesh geometry={parts.legs} castShadow receiveShadow>
        <meshPhysicalMaterial color="#0e0e10" roughness={0.2} clearcoat={1} clearcoatRoughness={0.12} />
      </mesh>
      <mesh geometry={parts.rim} material={rim} castShadow />
      <mesh geometry={parts.inside}>
        <meshStandardMaterial color="#17120f" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {children}
    </group>
  );
}

/** Pen or marker standing in the ball: `lean` is where its top end points. */
function Pen({ at: [x, z], lean: [lx, lz], length, r, color, cap }: { at: [number, number]; lean: [number, number]; length: number; r: number; color: string; cap: string }) {
  const turn = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(lx, 1, lz).normalize()), [lx, lz]);
  return (
    <group position={[x, 0.95, z]} quaternion={turn}>
      <mesh position-y={length / 2} castShadow>
        <cylinderGeometry args={[r, r, length, 18]} />
        <meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.4} />
      </mesh>
      <mesh position-y={length + 0.03} castShadow>
        <cylinderGeometry args={[r * 0.55, r * 0.9, 0.07, 18]} />
        <meshPhysicalMaterial color={cap} roughness={0.35} clearcoat={0.4} />
      </mesh>
      <mesh position={[0, length - 0.14, r + 0.012]} material={kit.nickel}>
        <boxGeometry args={[0.022, 0.26, 0.014]} />
      </mesh>
    </group>
  );
}

function Scissors({ position, turn }: { position: Position; turn: Position }) {
  const geometry = useMemo(() => {
    const parts = [mergeRods([{ from: [-0.035, 0, 0], to: [0.03, 0.62, 0], r: 0.026 }, { from: [0.035, 0, 0], to: [-0.03, 0.62, 0], r: 0.026 }])];
    for (const s of [-1, 1]) parts.push(new THREE.TorusGeometry(0.105, 0.024, 12, 36).scale(0.85, 1.25, 1).rotateZ(-s * 0.35).translate(s * 0.115, 0.74, 0));
    return mergeGeometries(parts);
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} position={position} rotation={turn} material={kit.satin} castShadow />;
}

/** The two of them side by side. */
export default function PenHolders({ position }: { position: Position }) {
  return (
    <group position={position}>
      <PoolBall number={8} position={[0, 0, 0]} rotation-y={0.12} scale={0.96}>
        <Pen at={[-0.13, 0.05]} lean={[-0.2, 0.04]} length={0.78} r={0.034} color="#151517" cap="#b9b6ae" />
        <Pen at={[-0.02, 0.12]} lean={[-0.03, 0.08]} length={0.62} r={0.032} color="#1f45b8" cap="#16328a" />
        <Scissors position={[0.11, 0.98, -0.03]} turn={[0.05, 0.25, -0.12]} />
      </PoolBall>
      <PoolBall number={15} position={[1.03, 0, -0.12]} rotation-y={-0.06} scale={0.96}>
        <Pen at={[0.02, 0.02]} lean={[0.08, -0.06]} length={0.6} r={0.045} color="#6b2418" cap="#54190f" />
        <Pen at={[0.13, 0.05]} lean={[0.24, 0.02]} length={0.72} r={0.045} color="#6b2418" cap="#54190f" />
        <Pen at={[-0.13, -0.06]} lean={[-0.16, -0.05]} length={0.86} r={0.028} color="#e3a51c" cap="#e58ea2" />
        <mesh position={[-0.05, 1.32, 0.15]} rotation={[-0.1, 0.1, 0.05]} castShadow>
          <boxGeometry args={[0.26, 0.24, 0.05]} />
          <meshStandardMaterial color="#9fd24a" roughness={0.8} />
        </mesh>
      </PoolBall>
    </group>
  );
}
