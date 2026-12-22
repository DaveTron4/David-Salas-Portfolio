import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTexture } from "./art";
import { kit } from "./kit";
import { approach, frameStep, moved, smooth } from "./layout";
import { Pressable } from "./Part";

const HOLES = 10;
/** Angle of each finger hole, leaving the gap for the finger stop at the lower right. */
const holeAngle = (i: number) => 0.42 + (i * 1.62 * Math.PI) / HOLES;
const DIAL_R = 0.56;
const HOLE_R = 0.41;

const Bakelite = () => <meshPhysicalMaterial color="#a81c14" roughness={0.3} clearcoat={1} clearcoatRoughness={0.12} normalMap={kit.clayNormal} normalScale={SURFACE} />;
const SURFACE = new THREE.Vector2(0.03, 0.03);

/** Side view of the case, front to the right. */
const CASE: [number, number][] = [[-0.98, 0], [1.02, 0], [1.02, 0.24], [0.9, 0.36], [0, 1.02], [-0.16, 1.08], [-0.66, 1.08], [-0.76, 1.02], [-0.98, 0.3]];
const SLOPE = Math.atan2(1.02 - 0.36, 0.9);

function caseGeometry() {
  const shape = new THREE.Shape(CASE.map(([x, y]) => new THREE.Vector2(x, y)));
  const width = 1.8;
  const bevel = 0.09;
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 6 });
  geometry.translate(0, 0, -width / 2 + bevel).rotateY(-Math.PI / 2);
  // Narrower toward the top
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) position.setX(i, position.getX(i) * (1.06 - position.getY(i) * 0.24));
  geometry.computeVertexNormals();
  return toCreasedNormals(geometry, 0.6);
}

function fingerWheel() {
  const shape = new THREE.Shape().absarc(0, 0, DIAL_R - 0.05, 0, Math.PI * 2);
  for (let i = 0; i < HOLES; i++) {
    const a = holeAngle(i);
    shape.holes.push(new THREE.Path().absarc(Math.cos(a) * HOLE_R * 0.92, Math.sin(a) * HOLE_R * 0.92, 0.082, 0, Math.PI * 2, true));
  }
  return new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 40 });
}

const numbers = () =>
  canvasTexture(512, 512, (g, w) => {
    g.fillStyle = "#efe6d0";
    g.fillRect(0, 0, w, w);
    g.fillStyle = "#1d1815";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = '700 58px "Barlow Condensed"';
    for (let i = 0; i < HOLES; i++) {
      const a = holeAngle(i);
      const r = (w / 2) * ((HOLE_R * 0.92) / DIAL_R);
      g.fillText(String((i + 1) % 10), w / 2 + Math.cos(a) * r, w / 2 - Math.sin(a) * r + 4);
    }
  });

const label = () =>
  canvasTexture(256, 256, (g, w) => {
    g.fillStyle = "#efe6d0";
    g.fillRect(0, 0, w, w);
    g.strokeStyle = "#a81c14";
    g.lineWidth = 8;
    g.beginPath();
    g.arc(w / 2, w / 2, w * 0.43, 0, 7);
    g.stroke();
    g.fillStyle = "#1d1815";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = '700 74px "Barlow Condensed"';
    g.fillText("DAVID", w / 2, w * 0.45);
    g.font = '600 40px "Barlow Condensed"';
    g.fillText("ATLANTA", w / 2, w * 0.68);
  });

const REST = new THREE.Vector3(0, 1.3, -0.4);
const LIFTED = new THREE.Vector3(-0.12, 2.15, 0.15);
const REST_Q = new THREE.Quaternion();
const LIFTED_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0.25, 0.42));
/** Where the cord leaves the handset, and where it enters the case. */
const CORD_END = new THREE.Vector3(-1.02, -0.2, 0);
const CORD_START = new THREE.Vector3(-0.9, 0.16, -0.5);

/** Coiled cord to the handset at `amount` of its way up. */
function cordGeometry(amount: number) {
  const end = CORD_END.clone().applyQuaternion(REST_Q.clone().slerp(LIFTED_Q, amount)).add(REST.clone().lerp(LIFTED, amount));
  const path = new THREE.CatmullRomCurve3([
    CORD_START,
    new THREE.Vector3(-1.35, 0.1, -0.35),
    new THREE.Vector3(-1.62, 0.11, 0.05),
    new THREE.Vector3(-1.56, 0.2 + amount * 0.3, 0.05 - (1 - amount) * 0.2),
    end.clone().lerp(new THREE.Vector3(-1.56, 0.3, 0), 0.4).add(new THREE.Vector3(-0.1, 0, 0)),
    end,
  ]);
  const turns = 46;
  const steps = turns * 10;
  const { normals, binormals } = path.computeFrenetFrames(steps);
  const points = path.getSpacedPoints(steps).map((p, i) => {
    const a = (i / steps) * turns * Math.PI * 2;
    const r = 0.055 * Math.min(1, i / 12, (steps - i) / 12);
    return p.addScaledVector(normals[i], Math.cos(a) * r).addScaledVector(binormals[i], Math.sin(a) * r);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), steps, 0.018, 5);
}

/** One geometry that morphs between the cord at rest and the cord pulled up. */
function morphingCord() {
  const rest = cordGeometry(0);
  const lifted = cordGeometry(1);
  rest.morphAttributes.position = [lifted.attributes.position];
  rest.morphAttributes.normal = [lifted.attributes.normal];
  return rest;
}

const CUP = [[0, 0.02], [0.2, 0.02], [0.27, 0], [0.29, 0.04], [0.28, 0.13], [0.22, 0.22], [0.12, 0.28], [0, 0.29]].map(([x, y]) => new THREE.Vector2(x, y));

function Handset() {
  const { grip, cup } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([[-0.86, 0.03, 0], [-0.6, 0.16, 0], [0, 0.23, 0], [0.6, 0.16, 0], [0.86, 0.03, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const cup = new THREE.LatheGeometry(CUP, 48);
    return { grip: new THREE.TubeGeometry(curve, 60, 0.125, 24), cup };
  }, []);
  useEffect(() => () => [grip, cup].forEach((g) => g.dispose()), [grip, cup]);
  return (
    <>
      <mesh geometry={grip} scale={[1, 1, 1.15]} castShadow receiveShadow>
        <Bakelite />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.86, -0.21, 0]} rotation-z={side * 0.12}>
          <mesh geometry={cup} castShadow receiveShadow>
            <Bakelite />
          </mesh>
          <mesh position-y={0.035} material={kit.nickel}>
            <cylinderGeometry args={[0.293, 0.293, 0.022, 48]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Rotary phone. Stands on y = 0; pressing it picks up the handset. */
export default function Phone({
  position,
  turn,
  offHook,
  onPress,
  reducedMotion,
}: {
  position: [number, number, number];
  turn: number;
  offHook: boolean;
  onPress: () => void;
  reducedMotion: boolean;
}) {
  const handset = useRef<THREE.Group>(null!);
  const cord = useRef<THREE.Mesh>(null!);
  const wheel = useRef<THREE.Group>(null!);
  const lift = useRef(0);
  const spin = useRef(0);
  const parts = useMemo(() => ({ body: caseGeometry(), wheel: fingerWheel(), cord: morphingCord() }), []);
  const prints = useMemo(() => ({ numbers: numbers(), label: label() }), []);
  useEffect(
    () => () => {
      Object.values(parts).forEach((g) => g.dispose());
      Object.values(prints).forEach((t) => t.dispose());
    },
    [parts, prints],
  );

  useFrame((state, delta) => {
    const target = offHook ? 1 : 0;
    if (lift.current === target && spin.current === target) return;
    const step = frameStep(delta, reducedMotion);
    lift.current = approach(lift.current, target, step / 0.55);
    // The dial turns once the handset is up, and is wound back unseen when it goes down.
    spin.current = offHook ? (lift.current === 1 ? approach(spin.current, 1, step / 1.3) : 0) : 0;
    const t = smooth(lift.current);
    handset.current.position.lerpVectors(REST, LIFTED, t);
    handset.current.quaternion.slerpQuaternions(REST_Q, LIFTED_Q, t);
    cord.current.morphTargetInfluences![0] = t;
    // Quick pull to the stop, slow run back
    const s = spin.current;
    wheel.current.rotation.z = -3.6 * (s < 0.35 ? smooth(s / 0.35) : 1 - smooth((s - 0.35) / 0.65));
    moved(state, "desk");
  });

  return (
    <Pressable position={position} rotation-y={turn} onPress={onPress}>
      <mesh geometry={parts.body} castShadow receiveShadow>
        <Bakelite />
      </mesh>
      {/* Dial, lying on the slope */}
      <group position={[0, 0.69 + Math.cos(SLOPE) * 0.012, 0.45 + Math.sin(SLOPE) * 0.012]} rotation-x={SLOPE - Math.PI / 2}>
        <mesh rotation-x={Math.PI / 2} position-z={0.02} material={kit.blackPlastic} castShadow>
          <cylinderGeometry args={[DIAL_R + 0.03, DIAL_R + 0.07, 0.07, 72]} />
        </mesh>
        <mesh position-z={0.0565} receiveShadow>
          <circleGeometry args={[DIAL_R, 64]} />
          <meshPhysicalMaterial map={prints.numbers} roughness={0.35} clearcoat={0.5} />
        </mesh>
        <group ref={wheel} position-z={0.066}>
          <mesh geometry={parts.wheel} material={kit.nickel} castShadow receiveShadow />
          <mesh position-z={0.022}>
            <circleGeometry args={[0.235, 48]} />
            <meshStandardMaterial map={prints.label} roughness={0.5} />
          </mesh>
          <mesh position-z={0.02} material={kit.nickel}>
            <torusGeometry args={[0.24, 0.014, 10, 56]} />
          </mesh>
        </group>
        <mesh position={[0.45, -0.17, 0.12]} rotation={[0, 0.25, -0.35]} material={kit.nickel} castShadow>
          <boxGeometry args={[0.26, 0.05, 0.016]} />
        </mesh>
      </group>
      {/* Cradle */}
      {[-1, 1].flatMap((side) =>
        [-0.62, -0.18].map((z) => (
          <mesh key={`${side}${z}`} position={[side * 0.52, 1.16, z]} rotation-z={side * -0.12} castShadow>
            <capsuleGeometry args={[0.055, 0.2, 8, 20]} />
            <Bakelite />
          </mesh>
        )),
      )}
      <group ref={handset} position={REST}>
        <Handset />
      </group>
      <mesh
        ref={(mesh) => {
          if (!mesh) return;
          cord.current = mesh;
          mesh.updateMorphTargets();
        }}
        geometry={parts.cord}
        material={kit.blackPlastic}
        castShadow
      />
    </Pressable>
  );
}
