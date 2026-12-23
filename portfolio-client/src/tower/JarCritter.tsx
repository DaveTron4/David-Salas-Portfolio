import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { kit } from "./kit";
import { frameStep } from "./layout";
import { time } from "./life";
import { Pressable } from "./Part";
import { sfx } from "./sfx";
import { blob, outline } from "./toys";

/** Edges of the glass catch the light; seen straight through, it is clear. */
const GLASS = {
  vertexShader: `
    varying vec3 vFacing;
    varying vec3 vView;
    void main() {
      vec4 at = modelViewMatrix * vec4(position, 1.0);
      vFacing = normalize(normalMatrix * normal);
      vView = normalize(-at.xyz);
      gl_Position = projectionMatrix * at;
    }`,
  fragmentShader: `
    varying vec3 vFacing;
    varying vec3 vView;
    void main() {
      float rim = pow(1.0 - abs(dot(normalize(vFacing), normalize(vView))), 2.6);
      gl_FragColor = vec4(vec3(0.62, 0.58, 0.48) * rim * 0.6 + vec3(0.012), 1.0);
    }`,
};

/** Seconds a fright lasts. */
const FRIGHT = 1.1;

/** Wick, a made-up creature: a squat amber drop with leaf ears and a light on a stalk. It jumps when its jar is tapped. Stands on y = 0. */
export default function JarCritter({ position }: { position: [number, number, number] }) {
  const parts = useMemo(() => {
    const stalk = new THREE.CatmullRomCurve3([[0, 0.72, 0], [0.02, 0.88, 0.02], [0.1, 0.99, 0.06], [0.2, 0.97, 0.1]].map((p) => new THREE.Vector3(...p)));
    return {
      glass: new THREE.LatheGeometry(outline([[0, 0], [0.5, 0.01], [0.68, 0.08], [0.74, 0.3], [0.74, 0.95], [0.68, 1.17], [0.5, 1.3], [0.46, 1.36], [0.46, 1.5], [0.5, 1.53]]), 64),
      cork: new THREE.LatheGeometry([[0, 1.36], [0.42, 1.36], [0.47, 1.52], [0.5, 1.74], [0.47, 1.77], [0, 1.77]].map(([r, y]) => new THREE.Vector2(r, y)), 48),
      band: new THREE.TorusGeometry(0.475, 0.022, 10, 56).rotateX(Math.PI / 2).translate(0, 1.4, 0),
      moss: mergeGeometries([[0, 0, 0.6, 0.09], [-0.32, 0.18, 0.26, 0.15], [0.34, -0.12, 0.24, 0.17], [0.12, -0.36, 0.26, 0.14]].map(([x, z, r, h]) => blob([x, 0.05, z], [r, h, r]))),
      body: mergeGeometries([
        new THREE.LatheGeometry(outline([[0, 0.06], [0.24, 0.07], [0.37, 0.18], [0.38, 0.34], [0.29, 0.52], [0.17, 0.66], [0.06, 0.75], [0, 0.76]]), 44),
        ...[-1, 1].flatMap((s) => [blob([s * 0.36, 0.27, 0.12], [0.06, 0.1, 0.06], [0, 0, s * 0.5]), blob([s * 0.16, 0.07, 0.16], [0.11, 0.06, 0.14])]),
      ]),
      ears: mergeGeometries([-1, 1].map((s) => blob([s * 0.31, 0.66, 0], [0.19, 0.075, 0.03], [0, 0, s * 0.55]))),
      belly: blob([0, 0.27, 0.13], [0.24, 0.18, 0.25]),
      face: mergeGeometries([...[-1, 1].map((s) => blob([s * 0.115, 0.475, 0.275], [0.036, 0.042, 0.025])), blob([0, 0.43, 0.32], [0.03, 0.012, 0.012])]),
      stalk: new THREE.TubeGeometry(stalk, 24, 0.018, 8),
      light: blob([0.22, 0.95, 0.11], [0.062, 0.062, 0.062]),
    };
  }, []);
  const glass = useMemo(() => new THREE.ShaderMaterial({ ...GLASS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  useEffect(
    () => () => {
      Object.values(parts).forEach((g) => g.dispose());
      glass.dispose();
    },
    [parts, glass],
  );

  const critter = useRef<THREE.Group>(null!);
  const fright = useRef(0);
  useFrame(({ invalidate }, delta) => {
    const t = time.value;
    let hop = 0;
    if (fright.current > 0) {
      fright.current = Math.max(0, fright.current - frameStep(delta, false));
      hop = fright.current / FRIGHT;
      invalidate();
    }
    const jump = Math.abs(Math.sin((1 - hop) * Math.PI * 3)) * hop;
    // Breathes, and looks around
    const breath = Math.sin(t * 2) * 0.014;
    critter.current.position.y = 0.1 + jump * 0.2;
    critter.current.scale.set(1 - breath - jump * 0.05, 1 + breath + jump * 0.08, 1 - breath - jump * 0.05);
    critter.current.rotation.y = -0.25 + Math.sin(t * 0.5) * 0.25 + Math.sin(hop * 26) * hop * 0.22;
  });

  return (
    <Pressable
      position={position}
      onPress={() => {
        fright.current = FRIGHT;
        sfx.critter();
      }}
    >
      <mesh geometry={parts.moss} receiveShadow>
        <meshStandardMaterial color="#4a5a26" roughness={1} />
      </mesh>
      <group ref={critter} position-y={0.1}>
        <mesh geometry={parts.body} castShadow receiveShadow>
          <meshPhysicalMaterial color="#e08a1e" roughness={0.45} clearcoat={0.4} clearcoatRoughness={0.3} emissive="#7a3a05" emissiveIntensity={0.35} />
        </mesh>
        <mesh geometry={parts.ears} castShadow>
          <meshStandardMaterial color="#a8361c" roughness={0.6} />
        </mesh>
        <mesh geometry={parts.belly}>
          <meshStandardMaterial color="#f6dfae" roughness={0.6} />
        </mesh>
        <mesh geometry={parts.face} material={kit.blackPlastic} />
        <mesh geometry={parts.stalk}>
          <meshStandardMaterial color="#8a3a14" roughness={0.6} />
        </mesh>
        <mesh geometry={parts.light}>
          <meshBasicMaterial color={[3.2, 2.1, 0.8]} />
        </mesh>
      </group>
      <mesh geometry={parts.glass} material={kit.glass} renderOrder={2} />
      <mesh geometry={parts.glass} material={glass} renderOrder={3} />
      <mesh geometry={parts.cork} castShadow receiveShadow>
        <meshStandardMaterial color="#a87c4c" roughness={0.95} />
      </mesh>
      <mesh geometry={parts.band} material={kit.brass} />
    </Pressable>
  );
}
