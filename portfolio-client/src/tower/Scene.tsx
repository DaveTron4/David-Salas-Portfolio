import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { cds, type Cd } from "./cds";
import { coverTexture, discTexture, lcdTexture, spineTexture, walnutTexture } from "./art";

export interface TowerState {
  /** CDs whose tray is pushed out. */
  out: ReadonlySet<number>;
  /** CD being held open in front of the camera. */
  active: number | null;
  /** CD sitting in the player. */
  loaded: number | null;
}

export interface TowerActions {
  toggleTray: (i: number) => void;
  open: (i: number) => void;
  load: (i: number) => void;
  eject: () => void;
  play: () => void;
}

type SceneProps = TowerState & TowerActions & { reducedMotion: boolean };

// Jewel case, seen from the front: width, height, thickness.
const CASE_W = 1.42;
const CASE_H = 1.25;
const CASE_T = 0.1;

const SLOTS = 7;
const PITCH = 0.2;
const MODULE_H = SLOTS * PITCH + 0.14;
const MODULES = Math.ceil(cds.length / SLOTS);
const BAY_X = -0.175;
const BUTTON_X = 0.71;
const FRONT = 0.8;
const EJECT = 1.05;

const TOWER_POS = new THREE.Vector3(1.4, 0, 0);
/** Turned so ejected trays move away from the button column. */
const TOWER_YAW = -0.34;
const PLAYER_POS = new THREE.Vector3(-1.75, 0, -0.1);
const PLAYER_YAW = 0.2;
const DISC_WELL = new THREE.Vector3(0, 1.47, 0.42);

const UP = new THREE.Vector3(0, 1, 0);
const TOWER_Q = new THREE.Quaternion().setFromAxisAngle(UP, TOWER_YAW);
const PLAYER_Q = new THREE.Quaternion().setFromAxisAngle(UP, PLAYER_YAW);
const DISC_WELL_WORLD = DISC_WELL.clone().applyQuaternion(PLAYER_Q).add(PLAYER_POS);
/** Lays an upright case flat with its spine facing the front of the tower. */
const LIE_FLAT = new THREE.Quaternion()
  .setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2))
  .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)))
  .invert();
const HOME_Q = TOWER_Q.clone().multiply(LIE_FLAT);

const slotY = (i: number) => {
  const fromTop = Math.floor(i / SLOTS);
  const base = (MODULES - 1 - fromTop) * MODULE_H;
  return base + 0.07 + (SLOTS - 1 - (i % SLOTS) + 0.5) * PITCH;
};

const smooth = (t: number) => t * t * (3 - 2 * t);
const approach = (from: number, to: number, step: number) =>
  from < to ? Math.min(to, from + step) : Math.max(to, from - step);

/** Seconds since the last frame, ignoring the gap after the scene was idle. */
const frameStep = (delta: number, reducedMotion: boolean) =>
  reducedMotion ? 1000 : Math.min(delta, 0.05);

const setCursor = (cursor: string) => {
  document.body.style.cursor = cursor;
};
const pointer = {
  onPointerOver: (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setCursor("pointer");
  },
  onPointerOut: () => setCursor(""),
};

function RBox({
  size,
  radius = 0.03,
  children,
  ...props
}: { size: [number, number, number]; radius?: number } & React.ComponentProps<"mesh">) {
  const [w, h, d] = size;
  const geometry = useMemo(
    () => new RoundedBoxGeometry(w, h, d, 4, Math.min(radius, w / 2.1, h / 2.1, d / 2.1)),
    [w, h, d, radius],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow {...props}>
      {children}
    </mesh>
  );
}

const Silver = ({ color = "#8b9096" }: { color?: string }) => (
  <meshStandardMaterial color={color} metalness={0.55} roughness={0.38} />
);

/* ------------------------------------------------------------------ Tower */

function EjectButton({ cd, pressed, onPress }: { cd: Cd; pressed: boolean; onPress: () => void }) {
  const [hover, setHover] = useState(false);
  const color = cd.kind === "project" ? cd.colors[0] : "#a3a8ad";
  return (
    <group
      position-z={pressed ? -0.035 : 0}
      onClick={(e) => {
        e.stopPropagation();
        onPress();
      }}
      onPointerOver={(e) => {
        pointer.onPointerOver(e);
        setHover(true);
      }}
      onPointerOut={() => {
        pointer.onPointerOut();
        setHover(false);
      }}
    >
      <RBox size={[0.27, 0.125, 0.12]} radius={0.045}>
        <meshStandardMaterial
          color={color}
          metalness={cd.kind === "project" ? 0.1 : 0.5}
          roughness={0.35}
          emissive={color}
          emissiveIntensity={hover ? 0.45 : 0}
        />
      </RBox>
      {/* The moulded ridge across each button */}
      <RBox size={[0.19, 0.022, 0.02]} radius={0.01} position={[0, 0, 0.062]}>
        <meshStandardMaterial color={color} metalness={0.2} roughness={0.3} />
      </RBox>
    </group>
  );
}

function Tray({ out, reducedMotion }: { out: boolean; reducedMotion: boolean }) {
  const ref = useRef<THREE.Group>(null!);
  const t = useRef(0);
  useFrame(({ invalidate }, delta) => {
    const target = out ? 1 : 0;
    if (t.current === target) return;
    t.current = approach(t.current, target, frameStep(delta, reducedMotion) / 0.45);
    ref.current.position.z = smooth(t.current) * EJECT;
    invalidate();
  });
  return (
    <group ref={ref}>
      <mesh position={[0, -0.062, 0.04]} castShadow receiveShadow>
        <boxGeometry args={[1.31, 0.018, 1.46]} />
        <meshStandardMaterial color="#4d545b" metalness={0.3} roughness={0.5} />
      </mesh>
      <RBox size={[1.31, 0.055, 0.05]} radius={0.015} position={[0, -0.05, FRONT - 0.015]}>
        <meshStandardMaterial color="#5a626a" metalness={0.35} roughness={0.45} />
      </RBox>
    </group>
  );
}

function Tower({
  out,
  toggleTray,
  reducedMotion,
}: Pick<SceneProps, "out" | "toggleTray" | "reducedMotion">) {
  return (
    <group position={TOWER_POS} rotation-y={TOWER_YAW}>
      {Array.from({ length: MODULES }, (_, m) => (
        <group key={m} position-y={m * MODULE_H}>
          <RBox size={[0.09, MODULE_H - 0.012, 1.62]} position={[-0.885, MODULE_H / 2, 0]}>
            <Silver />
          </RBox>
          <RBox size={[1.8, 0.06, 1.62]} position={[-0.03, 0.03, 0]}>
            <Silver />
          </RBox>
          <RBox size={[1.8, 0.06, 1.62]} position={[-0.03, MODULE_H - 0.036, 0]}>
            <Silver />
          </RBox>
          <mesh position={[BAY_X, MODULE_H / 2, -0.77]}>
            <boxGeometry args={[1.36, MODULE_H - 0.1, 0.04]} />
            <meshStandardMaterial color="#1d2023" roughness={0.9} />
          </mesh>
          {/* Rounded column that carries the eject buttons */}
          <RBox size={[0.44, MODULE_H - 0.012, 1.7]} radius={0.11} position={[BUTTON_X, MODULE_H / 2, 0.02]}>
            <Silver color="#7f858b" />
          </RBox>
        </group>
      ))}
      <RBox size={[1.9, 0.08, 1.7]} radius={0.04} position={[0, MODULES * MODULE_H + 0.03, 0]}>
        <Silver color="#6f757b" />
      </RBox>
      {cds.map((cd, i) => (
        <group key={cd.id} position-y={slotY(i)}>
          <group position-x={BAY_X}>
            <Tray out={out.has(i)} reducedMotion={reducedMotion} />
          </group>
          <group position={[BUTTON_X, 0, 0.87]}>
            <EjectButton cd={cd} pressed={out.has(i)} onPress={() => toggleTray(i)} />
          </group>
        </group>
      ))}
    </group>
  );
}

/* --------------------------------------------------------------- CD cases */

function InsideImage({ url }: { url: string }) {
  const source = useLoader(THREE.TextureLoader, url);
  const texture = useMemo(() => {
    const copy = source.clone();
    copy.colorSpace = THREE.SRGBColorSpace;
    copy.anisotropy = 8;
    return copy;
  }, [source]);
  useEffect(() => () => texture.dispose(), [texture]);
  const { width, height } = source.image as HTMLImageElement;
  const w = CASE_W - 0.14;
  return (
    <mesh position={[0, 0, 0.002]}>
      <planeGeometry args={[w, (w * height) / width]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function CdItem({
  cd,
  index,
  out,
  active,
  loaded,
  toggleTray,
  open,
  load,
  reducedMotion,
}: Omit<SceneProps, "eject" | "play" | "out" | "active" | "loaded"> & {
  cd: Cd;
  index: number;
  out: boolean;
  active: boolean;
  loaded: boolean;
}) {
  const caseRef = useRef<THREE.Group>(null!);
  const lidRef = useRef<THREE.Group>(null!);
  const discRef = useRef<THREE.Group>(null!);
  const spinRef = useRef<THREE.Group>(null!);
  const t = useRef({ out: 0, pick: 0, lid: 0, disc: 0, placed: false });

  const art = useMemo(
    () => ({ cover: coverTexture(cd), spine: spineTexture(cd), disc: discTexture(cd) }),
    [cd],
  );
  const spineQ = useMemo(
    () =>
      new THREE.Quaternion().setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(
          new THREE.Vector3(0, -1, 0),
          new THREE.Vector3(0, 0, 1),
          new THREE.Vector3(-1, 0, 0),
        ),
      ),
    [],
  );
  const tmp = useMemo(
    () => ({
      home: new THREE.Vector3(),
      held: new THREE.Vector3(),
      heldQ: new THREE.Quaternion(),
      tilt: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, 0.1, 0)),
      right: new THREE.Vector3(),
      disc: new THREE.Vector3(),
      discQ: new THREE.Quaternion(),
    }),
    [],
  );

  useFrame(({ camera, size, invalidate }, delta) => {
    const s = t.current;
    const step = frameStep(delta, reducedMotion);
    const lifted = active ? 1 : 0;
    const inPlayer = loaded ? 1 : 0;
    const discMoving = s.disc !== inPlayer;
    const lidTarget = (active && s.pick > 0.6) || discMoving ? 1 : 0;
    const settled =
      s.placed &&
      s.out === (out ? 1 : 0) &&
      s.pick === lifted &&
      s.lid === lidTarget &&
      !discMoving;
    const spinning = !reducedMotion && (active || loaded || discMoving);
    // A held case follows the camera, so keep placing it while active.
    if (settled && !spinning && !active) return;

    s.placed = true;
    s.out = approach(s.out, out ? 1 : 0, step / 0.45);
    if (active || s.lid < 0.35) s.pick = approach(s.pick, lifted, step / 0.8);
    s.lid = approach(s.lid, lidTarget, step / 0.7);
    if (!inPlayer || s.lid > 0.7) s.disc = approach(s.disc, inPlayer, step / 1);

    tmp.home
      .set(BAY_X, slotY(index) + 0.02, FRONT - 0.03 - CASE_W / 2 + smooth(s.out) * EJECT)
      .applyQuaternion(TOWER_Q)
      .add(TOWER_POS);

    const lid = smooth(s.lid);
    const pick = smooth(s.pick);
    const cam = camera as THREE.PerspectiveCamera;
    const halfV = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const halfH = halfV * (size.width / size.height);
    const distance = Math.max((CASE_W * 2) / 0.8 / (2 * halfH), CASE_H / 0.6 / (2 * halfV));
    tmp.right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    camera
      .getWorldDirection(tmp.held)
      .multiplyScalar(distance)
      .add(camera.position)
      .addScaledVector(tmp.right, (CASE_W / 2) * lid);
    tmp.heldQ.copy(camera.quaternion).multiply(tmp.tilt);

    const box = caseRef.current;
    box.position.lerpVectors(tmp.home, tmp.held, pick);
    box.quaternion.slerpQuaternions(HOME_Q, tmp.heldQ, pick);
    lidRef.current.rotation.y = -lid * (pick > 0.5 ? Math.PI - 0.16 : 1.3);

    box.updateMatrixWorld();
    const disc = smooth(s.disc);
    tmp.disc.set(0.05, 0, 0).applyMatrix4(box.matrixWorld);
    discRef.current.position.lerpVectors(tmp.disc, DISC_WELL_WORLD, disc);
    // Arc toward the viewer so the disc clears the case and the player.
    discRef.current.position.z += Math.sin(disc * Math.PI) * 0.5;
    discRef.current.quaternion.slerpQuaternions(
      tmp.discQ.copy(box.quaternion),
      PLAYER_Q,
      disc,
    );
    if (spinning) spinRef.current.rotation.z -= step * (loaded ? 2.6 : 0.5);
    else if (s.disc === 0) spinRef.current.rotation.z = 0;
    invalidate();
  });

  const [bg, , accent] = cd.colors;
  return (
    <>
      <group
        ref={caseRef}
        {...pointer}
        onClick={(e) => {
          e.stopPropagation();
          if (active) return;
          if (out) open(index);
          else toggleTray(index);
        }}
      >
        <mesh position={[0, 0, -0.03]} castShadow receiveShadow>
          <boxGeometry args={[CASE_W, CASE_H, 0.04]} />
          <meshPhysicalMaterial color="#1f2124" roughness={0.6} clearcoat={0.25} envMapIntensity={0.5} />
        </mesh>
        <mesh position={[-CASE_W / 2 - 0.002, 0, 0]} quaternion={spineQ}>
          <planeGeometry args={[CASE_H, CASE_T]} />
          <meshPhysicalMaterial map={art.spine} roughness={0.35} clearcoat={0.7} clearcoatRoughness={0.1} />
        </mesh>
        <group ref={lidRef} position={[-CASE_W / 2, 0, 0.006]}>
          <group position={[CASE_W / 2, 0, 0.022]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[CASE_W, CASE_H, 0.042]} />
              <meshPhysicalMaterial color={bg} roughness={0.3} clearcoat={0.8} />
            </mesh>
            <mesh position={[0, 0, 0.0225]}>
              <planeGeometry args={[CASE_W - 0.02, CASE_H - 0.02]} />
              <meshPhysicalMaterial map={art.cover} roughness={0.55} clearcoat={0.35} clearcoatRoughness={0.15} envMapIntensity={0.6} />
            </mesh>
            {/* Inside of the lid: the booklet */}
            <group position={[0, 0, -0.0225]} rotation-y={Math.PI}>
              <mesh>
                <planeGeometry args={[CASE_W - 0.04, CASE_H - 0.04]} />
                {cd.kind === "project" && cd.image ? (
                  <meshStandardMaterial color={accent} roughness={0.8} envMapIntensity={0.6} />
                ) : (
                  <meshStandardMaterial map={art.cover} roughness={0.8} envMapIntensity={0.6} />
                )}
              </mesh>
              {cd.kind === "project" && cd.image && active && <InsideImage url={cd.image} />}
            </group>
          </group>
        </group>
      </group>

      <group
        ref={discRef}
        {...pointer}
        onClick={(e) => {
          // While the disc is in a closed case, let the case take the click.
          if (!active || loaded) return;
          e.stopPropagation();
          load(index);
        }}
      >
        <group ref={spinRef}>
          <mesh castShadow={loaded}>
            <ringGeometry args={[0.085, 0.58, 72]} />
            <meshPhysicalMaterial map={art.disc} roughness={0.5} clearcoat={0.35} clearcoatRoughness={0.15} envMapIntensity={0.6} side={THREE.DoubleSide} />
          </mesh>
          <mesh position-z={0.001}>
            <ringGeometry args={[0.08, 0.19, 48]} />
            <meshPhysicalMaterial color="#dfe3e8" metalness={0.9} roughness={0.18} iridescence={1} iridescenceIOR={1.8} />
          </mesh>
        </group>
      </group>
    </>
  );
}

/* ----------------------------------------------------------------- Player */

function PlayerButton({
  color,
  x,
  radius,
  onClick,
}: {
  color: string;
  x: number;
  radius: number;
  onClick: () => void;
}) {
  return (
    <mesh
      position={[x, 0.47, 0.38]}
      rotation-x={Math.PI / 2}
      castShadow
      {...pointer}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <cylinderGeometry args={[radius, radius, 0.09, 40]} />
      <meshStandardMaterial color={color} roughness={0.25} />
    </mesh>
  );
}

function Player({ loaded, play, eject }: Pick<SceneProps, "loaded" | "play" | "eject">) {
  const cd = loaded === null ? null : cds[loaded];
  const line1 = cd ? cd.spine : "NO DISC";
  const line2 = !cd
    ? "PICK A CD"
    : cd.kind === "project"
      ? cd.liveUrl
        ? "PRESS PLAY > LIVE SITE"
        : "PRESS PLAY > GITHUB"
      : (cd.track ?? "TRACK TBA").toUpperCase();
  const lcd = useMemo(() => lcdTexture(line1, line2, line1 !== "NO DISC"), [line1, line2]);
  useEffect(() => () => lcd.dispose(), [lcd]);

  return (
    <group position={PLAYER_POS} rotation-y={PLAYER_YAW}>
      {/* Translucent shell behind the silver face */}
      <RBox size={[2.02, 2.2, 0.62]} radius={0.2} position={[0, 1.17, -0.16]} castShadow={false}>
        <meshPhysicalMaterial color="#79c4ea" transparent opacity={0.55} roughness={0.08} clearcoat={1} />
      </RBox>
      <RBox size={[1.82, 2.2, 0.6]} radius={0.14} position={[0, 1.17, 0.05]}>
        <Silver color="#c3c7cb" />
      </RBox>
      <mesh position={[0, DISC_WELL.y, 0.353]}>
        <circleGeometry args={[0.66, 72]} />
        <meshStandardMaterial color="#1b1f24" roughness={0.35} />
      </mesh>
      <mesh position={[0, DISC_WELL.y, 0.36]} castShadow>
        <torusGeometry args={[0.67, 0.035, 20, 90]} />
        <Silver color="#e2e5e8" />
      </mesh>
      <mesh position={[0, DISC_WELL.y, 0.4]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.07, 0.078, 0.11, 32]} />
        <Silver color="#e2e5e8" />
      </mesh>
      <RBox size={[1.16, 0.34, 0.05]} position={[-0.23, 0.47, 0.35]}>
        <meshStandardMaterial color="#14171b" roughness={0.2} />
      </RBox>
      <mesh position={[-0.23, 0.47, 0.378]}>
        <planeGeometry args={[1.08, 0.27]} />
        <meshBasicMaterial map={lcd} toneMapped={false} />
      </mesh>
      <PlayerButton color="#d6402b" x={0.5} radius={0.09} onClick={play} />
      <PlayerButton color="#e2a42b" x={0.72} radius={0.06} onClick={eject} />
    </group>
  );
}

/* ------------------------------------------------------------------- Room */

function Room() {
  const walnut = useMemo(walnutTexture, []);
  return (
    <>
      <mesh position={[0, 3, -3]} receiveShadow>
        <planeGeometry args={[60, 30]} />
        <meshStandardMaterial color="#ead7b4" roughness={1} />
      </mesh>
      <mesh position={[1.9, 2.3, -2.98]} receiveShadow>
        <circleGeometry args={[2.1, 96]} />
        <meshStandardMaterial color="#e39a3b" roughness={1} />
      </mesh>
      {/* Starburst clock */}
      <group position={[-2.1, 3.55, -2.85]}>
        {Array.from({ length: 16 }, (_, i) => {
          const length = i % 2 ? 0.42 : 0.68;
          const angle = (i * Math.PI) / 8;
          return (
            <group key={i} rotation-z={angle}>
              <mesh position-y={length / 2 + 0.12} castShadow>
                <cylinderGeometry args={[0.008, 0.016, length, 8]} />
                <meshStandardMaterial color="#b98a3a" metalness={0.8} roughness={0.35} />
              </mesh>
              <mesh position-y={length + 0.14} castShadow>
                <sphereGeometry args={[i % 2 ? 0.04 : 0.055, 20, 16]} />
                <meshStandardMaterial color={["#d6402b", "#1f8581"][Math.floor(i / 2) % 2]} roughness={0.35} />
              </mesh>
            </group>
          );
        })}
        <mesh rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.07, 48]} />
          <meshStandardMaterial map={walnut} roughness={0.5} />
        </mesh>
      </group>
      {/* Credenza */}
      <RBox size={[7.4, 0.14, 2.9]} position={[0, -0.07, 0]}>
        <meshStandardMaterial map={walnut} roughness={0.42} />
      </RBox>
      {["#1f8581", "#e2a42b", "#d6402b", "#efe0c0"].map((color, i) => (
        <RBox key={color} size={[1.74, 1.3, 0.08]} position={[-2.67 + i * 1.78, -0.82, 1.2]}>
          <meshStandardMaterial color={color} roughness={0.55} />
        </RBox>
      ))}
      <mesh position={[0, -0.82, 0]}>
        <boxGeometry args={[7.24, 1.36, 2.36]} />
        <meshStandardMaterial map={walnut} roughness={0.5} />
      </mesh>
    </>
  );
}

function Rig() {
  const { camera, size, gl, scene, invalidate } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const distance = Math.max(4.7 / (2 * half), 5.9 / (2 * half * aspect)) + 1;
    const target = new THREE.Vector3(0, 1.62, 0);
    cam.position.set(0, target.y + distance * 0.13, distance);
    cam.lookAt(target);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    invalidate();
  }, [camera, size, invalidate]);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.5;
    invalidate();
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, invalidate]);
  return null;
}

export default function Scene(props: SceneProps) {
  const { out, active, loaded, toggleTray, open, load, play, eject, reducedMotion } = props;
  useEffect(() => () => setCursor(""), []);
  return (
    <Canvas
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ fov: 26, near: 0.5, far: 80 }}
      role="img"
      aria-label="A silver CD tower and CD player on a walnut credenza. Use the CD list to operate it by keyboard."
    >
      <color attach="background" args={["#ead7b4"]} />
      <directionalLight
        color="#ffe2b8"
        intensity={2.5}
        position={[-4.5, 7, 8]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-4}
        shadow-normalBias={0.02}
        shadow-bias={-0.0004}
      />
      <Rig />
      <Room />
      <Tower out={out} toggleTray={toggleTray} reducedMotion={reducedMotion} />
      <Player loaded={loaded} play={play} eject={eject} />
      {cds.map((cd, i) => (
        <CdItem
          key={cd.id}
          cd={cd}
          index={i}
          out={out.has(i)}
          active={active === i}
          loaded={loaded === i}
          toggleTray={toggleTray}
          open={open}
          load={load}
          reducedMotion={reducedMotion}
        />
      ))}
    </Canvas>
  );
}
