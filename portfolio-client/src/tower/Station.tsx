import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { dialTexture } from "./art";
import { kit } from "./kit";
import { FLOOR_Y } from "./layout";
import { mergeBoxes, mergeRods } from "./merge";
import Part from "./Part";
import Plant from "./Plants";
import { Book } from "./Props";
import { seeded } from "./random";

const HALF_W = 4.55;
const BACK = -2.2;
const FRONT = 1.3;
const MIDDLE_Y = -2.75;
const LOWER_Y = -5.3;

/** Chrome wire rack with a walnut board on top. */
function Rack() {
  const { wires, posts } = useMemo(() => {
    const rods: Parameters<typeof mergeRods>[0] = [];
    for (const y of [-0.32, MIDDLE_Y, LOWER_Y]) {
      for (const z of [BACK, FRONT])
        for (const dy of [0, -0.17]) rods.push({ from: [-HALF_W, y + dy, z], to: [HALF_W, y + dy, z], r: 0.028 });
      for (const x of [-HALF_W, HALF_W])
        for (const dy of [0, -0.17]) rods.push({ from: [x, y + dy, BACK], to: [x, y + dy, FRONT], r: 0.028 });
      for (const z of [-1.1, 0.2]) rods.push({ from: [-HALF_W, y - 0.02, z], to: [HALF_W, y - 0.02, z], r: 0.022 });
      for (let x = -HALF_W + 0.16; x < HALF_W; x += 0.16) rods.push({ from: [x, y + 0.012, BACK], to: [x, y + 0.012, FRONT], r: 0.012 });
      // Zigzag truss along the front edge
      for (let i = 0; i < 26; i++) {
        const x = -HALF_W + (i * HALF_W * 2) / 26;
        const next = x + (HALF_W * 2) / 26;
        rods.push({ from: [x, y - (i % 2 ? 0.17 : 0), FRONT], to: [next, y - (i % 2 ? 0 : 0.17), FRONT], r: 0.011 });
      }
    }
    const corners = [-HALF_W, HALF_W].flatMap((x) => [BACK, FRONT].map((z) => [x, z] as const));
    const uprights = corners.flatMap(([x, z]) => [
      { from: [x, FLOOR_Y, z] as [number, number, number], to: [x, -0.2, z] as [number, number, number], r: 0.085 },
      ...[-0.4, MIDDLE_Y - 0.08, LOWER_Y - 0.08].map((y) => ({
        from: [x, y - 0.16, z] as [number, number, number],
        to: [x, y + 0.16, z] as [number, number, number],
        r: 0.125,
      })),
    ]);
    return { wires: mergeRods(rods, 6), posts: mergeRods(uprights, 24) };
  }, []);
  useEffect(
    () => () => {
      wires.dispose();
      posts.dispose();
    },
    [wires, posts],
  );
  return (
    <>
      <mesh geometry={wires} material={kit.silver} castShadow receiveShadow />
      <mesh geometry={posts} material={kit.silver} castShadow receiveShadow />
      <Part size={[HALF_W * 2 + 0.35, 0.22, 3.85]} bevel={0.03} position={[0, -0.11, -0.45]} material={kit.shelfWood} />
    </>
  );
}

/** Brushed desk lamp leaning over the CD player. */
function DeskLamp() {
  const target = useMemo(() => new THREE.Object3D(), []);
  const { arm, shade } = useMemo(
    () => ({
      arm: new THREE.CatmullRomCurve3(
        [[0, 0.1, 0], [0, 1.4, 0], [0, 2.9, 0], [-0.1, 3.4, 0.02], [-0.42, 3.62, 0.05], [-0.72, 3.5, 0.08]].map(
          (p) => new THREE.Vector3(...(p as [number, number, number])),
        ),
      ),
      shade: new THREE.LatheGeometry(
        [[0, 0.36], [0.12, 0.35], [0.17, 0.27], [0.32, 0.2], [0.46, 0.04], [0.52, -0.16], [0.5, -0.16], [0.44, 0.03], [0.3, 0.17], [0, 0.24]]
          .reverse()
          .map(([x, y]) => new THREE.Vector2(x, y)),
        56,
      ),
    }),
    [],
  );
  useEffect(() => () => shade.dispose(), [shade]);
  return (
    <group position={[-0.02, 0, -1.25]}>
      <mesh position-y={0.05} material={kit.nickel} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.46, 0.1, 56]} />
      </mesh>
      <mesh material={kit.nickel} castShadow>
        <tubeGeometry args={[arm, 80, 0.045, 16]} />
      </mesh>
      <group position={[-0.86, 3.3, 0.12]} rotation={[0.35, 0, -0.35]}>
        <mesh geometry={shade} material={kit.nickel} castShadow />
        <mesh position-y={-0.02}>
          <sphereGeometry args={[0.17, 24, 20]} />
          <meshBasicMaterial color={[3.4, 2.3, 1.2]} />
        </mesh>
      </group>
      <primitive object={target} position={[-1.1, 0, 1.5]} />
      <spotLight
        target={target}
        position={[-0.88, 3.22, 0.16]}
        color="#ffb86b"
        intensity={34}
        distance={9}
        decay={1.8}
        angle={1.05}
        penumbra={0.9}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={7}
        shadow-normalBias={0.03}
        shadow-camera-near={0.5}
      />
    </group>
  );
}

function Speaker({ x }: { x: number }) {
  return (
    <group position={[x, MIDDLE_Y + 0.04, -0.2]} rotation-y={x < 0 ? 0.12 : -0.12}>
      <Part size={[1.3, 2, 1.25]} bevel={0.03} position={[0, 1, 0]} material={kit.blackPlastic} />
      <Part size={[1.2, 1.9, 0.03]} bevel={0.012} position={[0, 1, 0.63]} material={kit.playerWood} />
      {([[0.72, 0.44], [1.5, 0.19]] as const).map(([y, r]) => (
        <group key={y} position={[0, y, 0.65]} rotation-x={Math.PI / 2}>
          <mesh rotation-x={Math.PI / 2} material={kit.blackPlastic}>
            <torusGeometry args={[r, r * 0.13, 16, 56]} />
          </mesh>
          {/* Cone sinks in toward the middle */}
          <mesh position-y={-0.005} material={kit.cone}>
            <cylinderGeometry args={[r, r * 0.35, 0.02, 48, 1]} />
          </mesh>
          <mesh position-y={0.01} scale={[1, 0.45, 1]} material={kit.blackPlastic}>
            <sphereGeometry args={[r * 0.36, 32, 16]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Tape deck on an amplifier, dials lit. */
function Decks() {
  const dial = useMemo(dialTexture, []);
  useEffect(() => () => dial.dispose(), [dial]);
  return (
    <group position={[-0.55, MIDDLE_Y + 0.04, -0.2]}>
      {[0, 0.72].map((y, i) => (
        <group key={y} position-y={y}>
          <Part size={[3, 0.64, 1.7]} bevel={0.02} position={[0, 0.38, 0]} material={kit.blackPlastic} />
          <Part size={[2.94, 0.6, 0.04]} bevel={0.012} position={[0, 0.38, 0.86]} material={i ? kit.faceplate : kit.casingDark} />
          <mesh position={[i ? 0.5 : -0.45, 0.42, 0.885]}>
            <planeGeometry args={[i ? 1 : 1.5, 0.3]} />
            <meshStandardMaterial color="#1b0d04" emissive="#ffffff" emissiveMap={dial} emissiveIntensity={i ? 0.8 : 1.3} roughness={0.3} />
          </mesh>
          {i === 1 && <Part size={[0.95, 0.38, 0.03]} bevel={0.01} position={[-0.75, 0.4, 0.885]} material={kit.blackPlastic} />}
          {(i ? [1.2] : [0.62, 0.95, 1.25]).map((x) => (
            <mesh key={x} position={[x, 0.4, 0.93]} rotation-x={Math.PI / 2} material={i ? kit.blackPlastic : kit.nickel} castShadow>
              <cylinderGeometry args={[0.115, 0.125, 0.12, 36]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

const COVERS = ["#8c2f2a", "#d8a13a", "#2d5f5d", "#e4ddcc", "#1f2a44", "#c4633a", "#6b7f52", "#3a2b3c", "#b9c3bd", "#a83e55"];

/** Row of thin upright things: records or untitled books. */
export function Row({ from, to, y, z, height, depth, thickness, seed }: { from: number; to: number; y: number; z: number; height: number; depth: number; thickness: number; seed: number }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const items = useMemo(() => {
    const random = seeded(seed);
    const list: { x: number; w: number; h: number; lean: number; color: string }[] = [];
    for (let x = from; x < to; ) {
      const w = thickness * random(0.7, 1.35);
      list.push({ x: x + w / 2, w: w * 0.94, h: height * random(0.9, 1), lean: random(-0.015, 0.03), color: COVERS[Math.floor(random(0, COVERS.length))] });
      x += w;
    }
    return list;
  }, [from, to, height, thickness, seed]);
  useEffect(() => {
    const [matrix, color] = [new THREE.Matrix4(), new THREE.Color()];
    items.forEach(({ x, w, h, lean, color: c }, i) => {
      matrix.makeRotationZ(lean).scale(new THREE.Vector3(w, h, depth)).setPosition(x, y + h / 2, z);
      ref.current.setMatrixAt(i, matrix);
      ref.current.setColorAt(i, color.set(c));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor!.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items, y, z, depth]);
  return (
    <instancedMesh key={items.length} ref={ref} args={[undefined, undefined, items.length]} castShadow receiveShadow>
      <boxGeometry />
      <meshStandardMaterial roughness={0.7} />
    </instancedMesh>
  );
}

const READING = [
  { title: "THE BURNING GOD", colors: ["#b5341f", "#f7e2b0"], size: [1.55, 0.3, 1.1], turn: 0.1 },
  { title: "THE DRAGON REPUBLIC", colors: ["#1f5c6b", "#f1e6cc"], size: [1.6, 0.31, 1.12], turn: -0.06 },
  { title: "THE POPPY WAR", colors: ["#ece3d0", "#a8231a"], size: [1.55, 0.28, 1.1], turn: 0.14 },
] as const;

/** Game Boy-sized console, screen on. */
function Handheld() {
  const body = useMemo(
    () => mergeBoxes([{ size: [0.62, 1, 0.17], at: [0, 0.5, 0], bevel: 0.05 }]),
    [],
  );
  useEffect(() => () => body.dispose(), [body]);
  return (
    <group position={[2.92, 0.02, 0.95]} rotation={[-0.3, -0.25, 0]}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshPhysicalMaterial color="#6a4fc0" roughness={0.35} clearcoat={0.4} />
      </mesh>
      <Part size={[0.5, 0.42, 0.02]} bevel={0.008} position={[0, 0.7, 0.086]} material={kit.blackPlastic} />
      <mesh position={[0, 0.71, 0.0975]}>
        <planeGeometry args={[0.36, 0.31]} />
        <meshStandardMaterial color="#26331a" emissive="#b8d86a" emissiveIntensity={0.55} />
      </mesh>
      <Part size={[0.2, 0.065, 0.03]} bevel={0.01} position={[-0.16, 0.32, 0.09]} material={kit.blackPlastic} />
      <Part size={[0.065, 0.2, 0.03]} bevel={0.01} position={[-0.16, 0.32, 0.09]} material={kit.blackPlastic} />
      {([[0.1, 0.28], [0.21, 0.35]] as const).map(([x, y]) => (
        <mesh key={x} position={[x, y, 0.095]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.048, 0.048, 0.03, 24]} />
          <meshStandardMaterial color="#e7b326" roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function Station() {
  const pile = READING.map((book, i) => ({
    ...book,
    y: READING.slice(0, i).reduce((sum, { size }) => sum + size[1], 0) + book.size[1] / 2,
  }));
  return (
    <>
      <Rack />
      <DeskLamp />
      {pile.map(({ y, turn, ...book }) => (
        <group key={book.title} position={[-3.5, y, 0.35]} rotation-y={turn}>
          <Book {...book} />
        </group>
      ))}
      <Plant kind="snake" seed={4} size={1.35} count={13} pot={[0.34, 0.5, "#d9d2c3"]} position={[-3.5, 0.89, 0.25]} />
      <Plant kind="monstera" seed={3} size={1.7} count={11} pot={[0.5, 0.72, "#b5583a"]} position={[3.55, 0, -0.75]} />
      <Handheld />
      <Speaker x={-3.45} />
      <Speaker x={3.45} />
      <Decks />
      <Row from={1.25} to={2.5} y={MIDDLE_Y + 0.04} z={-0.2} height={1.55} depth={1.1} thickness={0.17} seed={8} />
      <Row from={-4.2} to={-0.6} y={LOWER_Y + 0.04} z={-0.4} height={2} depth={2} thickness={0.055} seed={12} />
      <Part size={[1.9, 1.25, 1.9]} bevel={0.03} position={[1, LOWER_Y + 0.66, -0.3]} material={kit.playerWood} />
      <Plant kind="pothos" seed={9} size={1.3} count={11} drop={1.4} pot={[0.5, 0.75, "#e3ddcf"]} position={[3.2, LOWER_Y + 0.04, 0.2]} />
    </>
  );
}

export default memo(Station);
