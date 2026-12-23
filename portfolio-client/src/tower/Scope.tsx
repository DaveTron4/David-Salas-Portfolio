import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { canvasTexture } from "./art";
import { kit } from "./kit";
import { time } from "./life";
import { mergeBoxes, mergeRods, type Box } from "./merge";
import Part from "./Part";
import { readTraces, traces } from "./sound";

const [W, H, D] = [3.3, 1.62, 2.4];
const SCREEN: [number, number] = [1.28, 1.04];
const SCREEN_X = -0.82;

/** Two traces on a phosphor screen: the song that plays and its bass, or made-up waves when there is no sound to show. */
const TRACE = {
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    varying vec2 vUv;
    uniform float uTime;
    uniform float uLoud;
    uniform float uReal;
    uniform sampler2D uTraces;
    float wave(float x, float t) {
      float beat = 0.55 + 0.45 * pow(abs(sin(t * 2.1)), 3.0);
      float busy = sin(x * 21.0 - t * 5.0) * 0.5 + sin(x * 47.0 + t * 8.0) * 0.28 + sin(x * 83.0 - t * 13.0) * 0.2;
      float calm = sin(x * 12.0 - t * 2.6) * 0.45;
      return mix(calm, busy * beat, uLoud) * (0.6 + 0.4 * sin(x * 3.1 + t));
    }
    float second(float x, float t) {
      return mix(0.3 * sin(x * 8.0 + t * 1.7), 0.5 * sin(x * 30.0 + t * 6.0) * sin(x * 4.0 - t * 2.0), uLoud);
    }
    float line(float y, float f, float slope) {
      float d = abs(y - f) / sqrt(1.0 + slope * slope);
      return smoothstep(0.022, 0.004, d) + 0.32 * exp(-d * 24.0) / (1.0 + 0.12 * slope * slope);
    }
    void main() {
      vec2 p = vUv * vec2(${(SCREEN[0] / SCREEN[1]).toFixed(3)}, 1.0);
      float t = uTime;
      float e = 0.004;
      vec2 here = texture2D(uTraces, vec2(vUv.x, 0.5)).rg;
      vec2 next = texture2D(uTraces, vec2(vUv.x + e * ${(SCREEN[1] / SCREEN[0]).toFixed(3)}, 0.5)).rg;
      float a = 0.66 + mix(0.19 * wave(p.x, t), 0.2 * here.r, uReal);
      float a2 = 0.66 + mix(0.19 * wave(p.x + e, t), 0.2 * next.r, uReal);
      float b = 0.27 + mix(0.14 * second(p.x, t), 0.14 * here.g, uReal);
      float b2 = 0.27 + mix(0.14 * second(p.x + e, t), 0.14 * next.g, uReal);
      float glow = line(p.y, a, (a2 - a) / e) + 0.8 * line(p.y, b, (b2 - b) / e);
      vec2 cell = abs(fract(p * 8.0) - 0.5);
      float grid = smoothstep(0.485, 0.5, max(cell.x, cell.y));
      float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x) * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
      vec3 color = vec3(0.006, 0.07, 0.085) + vec3(0.02, 0.09, 0.1) * edge;
      color = mix(color, vec3(0.003, 0.02, 0.025), grid * 0.85);
      color += vec3(0.25, 1.35, 1.25) * glow;
      gl_FragColor = vec4(color, 1.0);
    }`,
};

const panelTexture = () =>
  canvasTexture(1320, 648, (g, w, h) => {
    g.fillStyle = "#cfcabd";
    g.fillRect(0, 0, w, h);
    const s = w / W;
    const at = (x: number, y: number): [number, number] => [w / 2 + x * s, h / 2 - y * s];
    g.fillStyle = g.strokeStyle = "#2c3034";
    g.lineWidth = 3;
    g.textAlign = "center";
    const text = (label: string, x: number, y: number, size = 26) => {
      g.font = `600 ${size}px "Barlow Condensed"`;
      g.fillText(label, ...at(x, y));
    };
    // Blocks of controls, boxed the way lab gear is
    for (const [x, y, bw, bh] of [[0.02, 0.68, 0.72, 1.32], [0.8, 0.68, 0.76, 1.32]]) g.strokeRect(...at(x, y), bw * s, bh * s);
    text("VERTICAL", 0.38, 0.55, 30);
    text("TIME BASE", 1.18, 0.55, 30);
    for (const [x, y] of [[0.38, 0.22], [1.18, 0.22]])
      for (let i = 0; i < 11; i++) {
        const a = Math.PI * (0.8 + (i / 10) * 1.4);
        g.beginPath();
        g.moveTo(...at(x + Math.cos(a) * 0.245, y - Math.sin(a) * 0.245));
        g.lineTo(...at(x + Math.cos(a) * 0.29, y - Math.sin(a) * 0.29));
        g.stroke();
      }
    text("Y POS", 0.2, -0.4);
    text("GAIN", 0.56, -0.4);
    text("X POS", 1, -0.4);
    text("LEVEL", 1.36, -0.4);
    text("DUAL TRACE", SCREEN_X, -0.72, 32);
  });

const KNOBS = [[0.38, 0.22, 0.19], [1.18, 0.22, 0.19], [0.2, -0.24, 0.1], [0.56, -0.24, 0.1], [1, -0.24, 0.1], [1.36, -0.24, 0.1]] as const;
const SOCKETS = [[0.2, -0.56], [0.56, -0.56], [1.18, -0.56]] as const;

/** Bench oscilloscope standing on y = 0. */
export default function Scope({ position, turn = 0, playing }: { position: [number, number, number]; turn?: number; playing: boolean }) {
  const panel = useMemo(panelTexture, []);
  const { dark, metal, knobs, leads } = useMemo(() => {
    const front = D / 2 + 0.06;
    return {
      dark: mergeBoxes([
        ...[-1, 1].flatMap((x) => [-1, 1].map((z): Box => ({ size: [0.24, 0.1, 0.24], at: [x * 1.4, 0.05, z * 0.95], bevel: 0.03 }))),
        // Vents on top
        ...Array.from({ length: 9 }, (_, i): Box => ({ size: [1.9, 0.012, 0.06], at: [0, H + 0.105, -0.75 + i * 0.16], bevel: 0.004 })),
        { size: [SCREEN[0] + 0.24, SCREEN[1] + 0.22, 0.12], at: [SCREEN_X, H / 2 + 0.2, D / 2 + 0.05], bevel: 0.05 },
      ]),
      metal: mergeRods([
        // Handle
        ...[-1, 1].map((x) => ({ from: [x * 1.72, H / 2 + 0.1, 0.5] as [number, number, number], to: [x * 1.72, H + 0.32, -0.2] as [number, number, number], r: 0.05 })),
        { from: [-1.72, H + 0.32, -0.2], to: [1.72, H + 0.32, -0.2], r: 0.06 },
        ...SOCKETS.map(([x, y]) => ({ from: [x, y + H / 2 + 0.1, front - 0.04] as [number, number, number], to: [x, y + H / 2 + 0.1, front + 0.12] as [number, number, number], r: 0.07 })),
      ], 20),
      knobs: mergeRods(KNOBS.map(([x, y, r]) => ({ from: [x, y + H / 2 + 0.1, front - 0.05], to: [x, y + H / 2 + 0.1, front + 0.13], r })), 32),
      leads: SOCKETS.slice(0, 2).map(([x, y], i) => {
        const from = y + H / 2 + 0.1;
        return new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([[x, from, front + 0.1], [x, from - 0.08, front + 0.34], [x + 0.3 + i * 0.35, 0.04, front + 0.42 + i * 0.12], [2 + i * 0.1, 0.03, 0.9 - i * 0.2], [2.3, 0.03, -0.6]].map((p) => new THREE.Vector3(...(p as [number, number, number])))),
          60, 0.028, 8,
        );
      }),
    };
  }, []);
  useEffect(() => () => [panel, dark, metal, knobs, ...leads].forEach((p) => p.dispose()), [panel, dark, metal, knobs, leads]);

  // Handed over whole: as a tag, the material would copy the clock and never see it move
  const phosphor = useMemo(() => new THREE.ShaderMaterial({ ...TRACE, uniforms: { uTime: time, uLoud: { value: 0 }, uReal: { value: 0 }, uTraces: { value: traces } } }), []);
  useEffect(() => () => phosphor.dispose(), [phosphor]);
  const screen = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>>(null!);
  useFrame(() => {
    const { uLoud, uReal } = screen.current.material.uniforms;
    uLoud.value += ((playing ? 1 : 0) - uLoud.value) * 0.12;
    uReal.value += ((playing && readTraces() ? 1 : 0) - uReal.value) * 0.2;
  });
  return (
    <group position={position} rotation-y={turn}>
      <Part size={[W + 0.06, H, D]} bevel={0.05} position={[0, H / 2 + 0.1, -0.02]}>
        <meshStandardMaterial color="#3c5a63" roughness={0.55} metalness={0.2} />
      </Part>
      <mesh position={[0, H / 2 + 0.1, D / 2 + 0.002]} receiveShadow>
        <planeGeometry args={[W - 0.06, H - 0.08]} />
        <meshStandardMaterial map={panel} roughness={0.5} metalness={0.15} />
      </mesh>
      <mesh geometry={dark} material={kit.blackPlastic} castShadow receiveShadow />
      <mesh geometry={metal} material={kit.nickel} castShadow />
      <mesh geometry={knobs} material={kit.casingDark} castShadow />
      {KNOBS.map(([x, y, r], i) => (
        <mesh key={i} position={[x, y + H / 2 + 0.1, D / 2 + 0.192]}>
          <circleGeometry args={[r * 0.55, 28]} />
          <meshStandardMaterial color="#c8372a" roughness={0.4} />
        </mesh>
      ))}
      {leads.map((geometry, i) => (
        <mesh key={i} geometry={geometry} castShadow>
          <meshStandardMaterial color={i ? "#1b1b1b" : "#b52a20"} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[SCREEN_X, H / 2 + 0.2, D / 2 + 0.114]} ref={screen} material={phosphor}>
        <planeGeometry args={SCREEN} />
      </mesh>
      {/* Curved glass in front */}
      <mesh position={[SCREEN_X, H / 2 + 0.2, D / 2 + 0.118]} material={kit.glass}>
        <planeGeometry args={SCREEN} />
      </mesh>
      {/* Power light */}
      <mesh position={[-1.52, 0.22, D / 2 + 0.02]}>
        <sphereGeometry args={[0.035, 16, 12]} />
        <meshBasicMaterial color={[3, 0.5, 0.2]} />
      </mesh>
    </group>
  );
}
