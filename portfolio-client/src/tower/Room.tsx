import { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import { kit } from "./kit";
import { CEILING_LAMPS, FLOOR_Y, LOCKERS_X, WALL_Z } from "./layout";
import { mergeRods } from "./merge";
import Part from "./Part";
import Plant from "./Plants";
import { posterTexture, type Print } from "./posters";

const WALL_TOP = 15;

/** Low evening sun, soft enough to only model the shapes. The lamps do the rest. */
function Daylight({ detail }: { detail: number }) {
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <hemisphereLight args={["#ffeedd", "#7d6350", 0.62]} />
      <primitive object={target} position={[7, 1, 0]} />
      <directionalLight
        target={target}
        color="#ffdfbd"
        intensity={1.45}
        position={[-6, 14, 19]}
        castShadow
        shadow-mapSize={[detail, detail]}
        shadow-camera-left={-17}
        shadow-camera-right={19}
        shadow-camera-top={12}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-normalBias={0.03}
        shadow-bias={-0.0004}
        shadow-radius={9}
      />
    </>
  );
}

/** Cage pendant with a filament bulb. The origin is the middle of the bulb. */
function Pendant({ position }: { position: THREE.Vector3 }) {
  const { cage, bulb, filament } = useMemo(() => {
    const rods: Parameters<typeof mergeRods>[0] = [];
    // Bail from the socket up to the cord
    for (const side of [-1, 1]) {
      rods.push({ from: [side * 0.13, 0.52, 0], to: [side * 0.34, 0.7, 0], r: 0.016 });
      rods.push({ from: [side * 0.34, 0.7, 0], to: [side * 0.34, 0.86, 0], r: 0.016 });
      rods.push({ from: [side * 0.34, 0.86, 0], to: [0, 1.12, 0], r: 0.016 });
    }
    for (let i = 0; i < 6; i++) {
      const [x, z] = [Math.sin((i * Math.PI) / 3), Math.cos((i * Math.PI) / 3)];
      rods.push({ from: [x * 0.2, 0.36, z * 0.2], to: [x * 0.4, 0.3, z * 0.4], r: 0.014 });
      rods.push({ from: [x * 0.4, 0.3, z * 0.4], to: [x * 0.44, -0.12, z * 0.44], r: 0.014 });
    }
    const lathe = (points: number[][]) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 40);
    const loops = new THREE.CatmullRomCurve3(
      Array.from({ length: 13 }, (_, i) => new THREE.Vector3(Math.sin(i * 1.05) * 0.075, i % 2 ? 0.12 : -0.13, Math.cos(i * 1.05) * 0.075)),
    );
    return {
      cage: mergeRods(rods),
      bulb: lathe([[0, -0.3], [0.09, -0.28], [0.18, -0.2], [0.215, -0.08], [0.2, 0.04], [0.13, 0.18], [0.1, 0.28]]),
      filament: new THREE.TubeGeometry(loops, 90, 0.011, 6),
    };
  }, []);
  useEffect(() => () => [cage, bulb, filament].forEach((g) => g.dispose()), [cage, bulb, filament]);
  return (
    <group position={position}>
      <mesh position-y={1.12 + 4} material={kit.blackPlastic}>
        <cylinderGeometry args={[0.022, 0.022, 8, 10]} />
      </mesh>
      <mesh position-y={0.42} material={kit.blackSteel} castShadow>
        <cylinderGeometry args={[0.13, 0.2, 0.3, 36]} />
      </mesh>
      <mesh geometry={cage} material={kit.blackSteel} />
      {[0.29, 0.16, 0.02, -0.12].map((y, i) => (
        <mesh key={y} position-y={y} rotation-x={Math.PI / 2} material={kit.blackSteel}>
          <torusGeometry args={[0.4 + i * 0.014, 0.015, 8, 56]} />
        </mesh>
      ))}
      <mesh geometry={bulb}>
        <meshBasicMaterial color="#ff9d42" transparent opacity={0.42} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={filament}>
        <meshBasicMaterial color={[9, 5, 1.7]} />
      </mesh>
      <pointLight color="#ffc894" intensity={13} distance={13} decay={1.7} />
    </group>
  );
}

function Poster({ print, position: [x, y], height, frame = "black" }: { print: Print; position: [number, number]; height: number; frame?: "black" | "wood" }) {
  const texture = useMemo(() => posterTexture(print), [print]);
  useEffect(() => () => texture.dispose(), [texture]);
  const width = height * 0.75;
  return (
    <group position={[x, y, WALL_Z + 0.05]}>
      <Part size={[width + 0.16, height + 0.16, 0.1]} bevel={0.012} material={frame === "wood" ? kit.playerWood : kit.blackPlastic} />
      <mesh position-z={0.052} receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={texture} roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Pot in a rope hanger, tied to the pipe. */
function Hanging({ x, y, seed }: { x: number; y: number; seed: number }) {
  const ropes = useMemo(() => {
    const top = PIPE_Y - y;
    return mergeRods(
      [0, 1, 2].map((i) => {
        const a = (i * Math.PI * 2) / 3 + 0.5;
        return { from: [Math.sin(a) * 0.5, 0.6, Math.cos(a) * 0.5], to: [0, top, 0], r: 0.014 };
      }),
    );
  }, [y]);
  useEffect(() => () => ropes.dispose(), [ropes]);
  return (
    <Plant kind="pothos" seed={seed} size={1.35} count={15} drop={2} pot={[0.5, 0.65, "#c98d5e"]} position={[x, y, WALL_Z + 0.75]}>
      <mesh geometry={ropes} castShadow>
        <meshStandardMaterial color="#cdb48c" roughness={1} />
      </mesh>
    </Plant>
  );
}

const PIPE_Y = 5.75;
const PIPE_Z = WALL_Z + 0.75;

function Room({ stacked }: { stacked: boolean }) {
  const wallHeight = WALL_TOP - FLOOR_Y;
  const brackets = [-10.4, -5.6, -0.8, 4];
  return (
    <>
      {/* Phones get lighter shadows */}
      <Daylight key={stacked ? "stacked" : "wide"} detail={stacked ? 2048 : 4096} />
      <mesh position={[10, FLOOR_Y + wallHeight / 2, WALL_Z]} material={kit.concrete} receiveShadow>
        <planeGeometry args={[64, wallHeight]} />
      </mesh>
      <mesh position={[10, FLOOR_Y, WALL_Z + 25]} rotation-x={-Math.PI / 2} material={kit.floor} receiveShadow>
        <planeGeometry args={[64, 50]} />
      </mesh>
      <Part size={[64, 0.55, 0.12]} bevel={0.02} position={[10, FLOOR_Y + 0.27, WALL_Z + 0.06]} material={kit.blackSteel} />

      {CEILING_LAMPS[stacked ? "stacked" : "wide"].map((position) => (
        <Pendant key={position.x} position={position} />
      ))}

      {/* Pipe under the name; plants hang from it */}
      <mesh position={[-4, PIPE_Y, PIPE_Z]} rotation-z={Math.PI / 2} material={kit.blackSteel} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 18, 24]} />
      </mesh>
      {brackets.map((x) => (
        <mesh key={x} position={[x, PIPE_Y, (WALL_Z + PIPE_Z) / 2]} rotation-x={Math.PI / 2} material={kit.blackSteel} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.75, 16]} />
        </mesh>
      ))}
      <Hanging x={-4.55} y={3.7} seed={21} />
      <Hanging x={4.5} y={4} seed={27} />

      <Poster print="poppy" position={[-2.45, 3.7]} height={2.5} />
      <Poster print="arches" position={[-0.1, 4.1]} height={1.8} frame="wood" />
      <Poster print="night" position={[2.35, 4.05]} height={2.4} />
      <Poster print="hills" position={[6.9, 2.9]} height={3.4} frame="wood" />
      <Poster print="leaves" position={[LOCKERS_X + 13.2, 3.2]} height={3.6} />

      <Plant kind="palm" seed={5} size={6.4} count={13} pot={[0.95, 1.6, "#8d8a83"]} position={[5.9, FLOOR_Y, 0]} />
      <Plant kind="snake" seed={6} size={3.4} count={16} pot={[0.75, 1.3, "#b5583a"]} position={[-6.4, FLOOR_Y, -0.3]} />
      <Plant kind="monstera" seed={11} size={3.7} count={15} pot={[0.95, 1.5, "#d9d2c3"]} position={[LOCKERS_X + 13.5, FLOOR_Y, -0.2]} />

      {/* Warm wash over the lockers */}
      <pointLight color="#ffdbb0" position={[LOCKERS_X + 3.5, 7.5, 10]} intensity={150} distance={34} decay={1.9} />
    </>
  );
}

export default memo(Room);
