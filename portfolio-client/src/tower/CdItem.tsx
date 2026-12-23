import { memo, Suspense, useEffect, useMemo, useRef, useState, type Ref } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import type { Cd } from "./cds";
import { coverTexture, discTexture, spineTexture } from "./art";
import { kit } from "./kit";
import {
  approach,
  BAY_X,
  CASE_H,
  CASE_T,
  CASE_W,
  DISC_ABOVE,
  DISC_LOADED,
  EJECT,
  frameStep,
  heldDistance,
  FRONT,
  HOME_Q,
  PLAYER_Q,
  slotY,
  smooth,
  TOWER_POS,
  TOWER_Q,
  moved,
  setCursor,
} from "./layout";
import { mergeBoxes, type Box } from "./merge";
import Part, { Pressable } from "./Part";

const BOOKLET_W = 1.24;
const BOOKLET_H = 1.2;
/** The booklet leaves the ribbed hinge strip uncovered on the left. */
const BOOKLET_X = 0.055;
const DISC_X = 0.055;

/** Molded rim of one half of a jewel case, w x h around the origin. */
const RIM = mergeBoxes(
  [-1, 1].flatMap((side): Box[] => [
    { size: [CASE_W, 0.016, 0.047], at: [0, side * (CASE_H / 2 - 0.007), 0], bevel: 0.004 },
    { size: [0.016, CASE_H, 0.047], at: [side * (CASE_W / 2 - 0.007), 0, 0], bevel: 0.004 },
  ]),
);
/** What only shows on the lid: tabs that hold the booklet and the line of the hinge. */
const LID_DETAILS = mergeBoxes([
  ...[-1, 1].flatMap((side): Box[] => [-0.32, 0.38].map((x): Box => ({ size: [0.12, 0.02, 0.008], at: [x, side * (CASE_H / 2 - 0.02), -0.012], bevel: 0.003 }))),
  { size: [0.006, CASE_H - 0.03, 0.048], at: [-CASE_W / 2 + 0.115, 0, 0], bevel: 0.002 },
  ...[-1, 1].map((side): Box => ({ size: [0.075, 0.03, 0.05], at: [-CASE_W / 2 + 0.045, side * (CASE_H / 2 - 0.01), 0], bevel: 0.01 })),
]);

const SPINE_Q = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(-1, 0, 0),
  ),
);
/** Light added to the art of a held case, as if the room's lamps were turned to it. */
const HELD_LIGHT = 0.42;
const HELD_TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0.12, 0));

function InsideImage({ url }: { url: string }) {
  const source = useLoader(THREE.TextureLoader, url);
  const texture = useMemo(() => {
    const copy = source.clone();
    copy.colorSpace = THREE.SRGBColorSpace;
    copy.anisotropy = 16;
    return copy;
  }, [source]);
  useEffect(() => () => texture.dispose(), [texture]);
  const { width, height } = source.image as HTMLImageElement;
  const w = BOOKLET_W - 0.1;
  return (
    <mesh position-z={0.002}>
      <planeGeometry args={[w, (w * height) / width]} />
      <meshStandardMaterial map={texture} emissive="#ffffff" emissiveMap={texture} emissiveIntensity={HELD_LIGHT} roughness={0.6} />
    </mesh>
  );
}

function Disc({ label, shadow, glow }: { label: THREE.Texture; shadow: boolean; glow: Ref<THREE.MeshPhysicalMaterial> }) {
  return (
    <>
      <mesh castShadow={shadow}>
        <ringGeometry args={[0.2, 0.588, 96]} />
        <meshPhysicalMaterial ref={glow} map={label} emissive="#ffffff" emissiveMap={label} emissiveIntensity={0} roughness={0.38} clearcoat={0.5} clearcoatRoughness={0.12} side={THREE.DoubleSide} />
      </mesh>
      <mesh material={kit.mirror}>
        <ringGeometry args={[0.115, 0.2, 72]} />
      </mesh>
      <mesh material={kit.mirror}>
        <ringGeometry args={[0.588, 0.6, 96]} />
      </mesh>
      {/* Clear plastic hub */}
      <mesh material={kit.glass}>
        <ringGeometry args={[0.075, 0.115, 64]} />
      </mesh>
      <mesh position-z={0.002} material={kit.chrome}>
        <ringGeometry args={[0.158, 0.163, 72]} />
      </mesh>
    </>
  );
}

function CdItem({
  cd,
  index,
  out,
  active,
  loaded,
  playing,
  toggleTray,
  open,
  load,
  reducedMotion,
}: {
  cd: Cd;
  index: number;
  out: boolean;
  active: boolean;
  loaded: boolean;
  /** Whether the disc turns while it sits in the player. */
  playing: boolean;
  toggleTray: (i: number) => void;
  open: (i: number) => void;
  load: (i: number) => void;
  reducedMotion: boolean;
}) {
  // Fetch the picture when the tray first opens, then keep it.
  const [showImage, setShowImage] = useState(false);
  if (out && !showImage) setShowImage(true);

  const caseRef = useRef<THREE.Group>(null!);
  const lidRef = useRef<THREE.Group>(null!);
  /** Printed parts, which are lit a little while the case is held up. */
  const prints = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const sheenRef = useRef<THREE.Group>(null!);
  const discRef = useRef<THREE.Group>(null!);
  const spinRef = useRef<THREE.Group>(null!);
  const t = useRef({ out: 0, pick: 0, lid: 0, disc: 0, placed: false });

  const art = useMemo(
    () => ({ cover: coverTexture(cd), spine: spineTexture(cd), disc: discTexture(cd) }),
    [cd],
  );
  const tmp = useMemo(
    () => ({
      home: new THREE.Vector3(),
      held: new THREE.Vector3(),
      heldQ: new THREE.Quaternion(),
      right: new THREE.Vector3(),
    }),
    [],
  );

  useFrame(({ camera, gl, invalidate }, delta) => {
    const s = t.current;
    const step = frameStep(delta, reducedMotion);
    const lifted = active ? 1 : 0;
    const inPlayer = loaded ? 1 : 0;
    const discMoving = s.disc !== inPlayer;
    // The lid only needs to be open while the disc is near the case.
    const lidTarget = (active && s.pick > 0.6) || (discMoving && s.disc < 0.3) ? 1 : 0;
    const settled =
      s.placed && s.out === (out ? 1 : 0) && s.pick === lifted && s.lid === lidTarget && !discMoving;
    const spinning = !reducedMotion && ((active && !loaded) || (loaded && playing) || discMoving);
    // A held case follows the camera, so place it again whenever a frame is drawn.
    if (settled && !spinning && !active) return;

    s.placed = true;
    s.out = approach(s.out, out ? 1 : 0, step / 0.45);
    if (active || s.lid < 0.35) s.pick = approach(s.pick, lifted, step / 0.8);
    s.lid = approach(s.lid, lidTarget, step / 0.7);
    if (!inPlayer || s.disc > 0 || s.lid > 0.7) s.disc = approach(s.disc, inPlayer, step / 1.6);

    tmp.home
      .set(BAY_X, slotY(index) + 0.01, FRONT - 0.03 - CASE_W / 2 + smooth(s.out) * EJECT)
      .applyQuaternion(TOWER_Q)
      .add(TOWER_POS);

    const lid = smooth(s.lid);
    const pick = smooth(s.pick);
    const cam = camera as THREE.PerspectiveCamera;
    tmp.right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    camera
      .getWorldDirection(tmp.held)
      .multiplyScalar(heldDistance(cam))
      .add(camera.position)
      .addScaledVector(tmp.right, (CASE_W / 2) * lid);
    tmp.heldQ.copy(camera.quaternion).multiply(HELD_TILT);

    const box = caseRef.current;
    box.position.lerpVectors(tmp.home, tmp.held, pick);
    box.quaternion.slerpQuaternions(HOME_Q, tmp.heldQ, pick);
    lidRef.current.rotation.y = -lid * (pick > 0.5 ? Math.PI - 0.16 : 1.3);
    sheenRef.current.visible = pick > 0;
    for (const material of prints.current) if (material) material.emissiveIntensity = pick * HELD_LIGHT;
    box.updateMatrixWorld();

    // Fly to just above the player, then drop into the slot.
    const disc = discRef.current;
    const fly = smooth(Math.min(1, s.disc / 0.6));
    const drop = smooth(Math.max(0, (s.disc - 0.6) / 0.4));
    disc.position.set(DISC_X, 0, 0.004).applyMatrix4(box.matrixWorld).lerp(DISC_ABOVE, fly);
    disc.position.z += Math.sin(fly * Math.PI) * 0.5;
    if (drop > 0) disc.position.lerpVectors(DISC_ABOVE, DISC_LOADED, drop);
    disc.quaternion.slerpQuaternions(box.quaternion, PLAYER_Q, fly);

    if (spinning && (s.disc === 1 || s.disc === 0)) spinRef.current.rotation.z -= step * (loaded ? 2.6 : 0.5);
    else if (!spinning && s.disc === 0) spinRef.current.rotation.z = 0;
    if (!settled) moved({ gl, invalidate }, "station");
    else if (spinning) invalidate();
  });

  // The window's shadow would make a case held up to the viewer hard to read.
  const receiveShadow = !active;
  return (
    <>
      <Pressable
        ref={caseRef}
        cursor={active ? "default" : "pointer"}
        onPress={() => {
          if (active) return;
          if (out) open(index);
          else toggleTray(index);
        }}
      >
        {/* Clear shell, printed back card, black tray */}
        <Part size={[CASE_W, CASE_H, 0.05]} bevel={0.006} position={[0, 0, -0.026]} material={kit.caseGlass} castShadow={false} renderOrder={1} />
        <mesh geometry={RIM} material={kit.caseEdge} position-z={-0.026} renderOrder={2} />
        <mesh position={[0, 0, -0.043]} castShadow receiveShadow={receiveShadow}>
          <boxGeometry args={[CASE_W - 0.016, CASE_H - 0.03, 0.006]} />
          <meshStandardMaterial color={cd.colors[0]} roughness={0.6} />
        </mesh>
        <Part size={[CASE_W - 0.02, CASE_H - 0.03, 0.03]} bevel={0.005} position={[0.004, 0, -0.022]} material={kit.blackPlastic} receiveShadow={receiveShadow} />
        <mesh position={[-CASE_W / 2 + 0.066, 0, -0.006]} material={kit.ribs}>
          <planeGeometry args={[0.09, CASE_H - 0.06]} />
        </mesh>
        <mesh position={[DISC_X, 0, -0.0062]} material={kit.interior} receiveShadow={receiveShadow}>
          <circleGeometry args={[0.612, 96]} />
        </mesh>
        <mesh position={[DISC_X, 0, -0.0055]} material={kit.tray}>
          <ringGeometry args={[0.606, 0.614, 96]} />
        </mesh>
        <mesh position={[DISC_X, 0, 0.002]} rotation-x={Math.PI / 2} material={kit.blackPlastic}>
          <cylinderGeometry args={[0.068, 0.072, 0.018, 12]} />
        </mesh>
        <mesh position={[-CASE_W / 2 - 0.001, 0, -0.001]} quaternion={SPINE_Q} receiveShadow={receiveShadow}>
          <planeGeometry args={[CASE_H - 0.02, CASE_T - 0.012]} />
          <meshPhysicalMaterial map={art.spine} roughness={0.5} clearcoat={0.8} clearcoatRoughness={0.06} />
        </mesh>

        <group ref={lidRef} position={[-CASE_W / 2, 0, 0.006]}>
          <group position={[CASE_W / 2, 0, 0.022]}>
            <Part size={[CASE_W, CASE_H, 0.044]} bevel={0.006} material={kit.caseGlass} castShadow={false} renderOrder={1} />
            <mesh geometry={RIM} material={kit.caseEdge} renderOrder={2} />
            <mesh geometry={LID_DETAILS} material={kit.caseEdge} renderOrder={2} />
            {/* Reflections only show on a case held up to the viewer */}
            <group ref={sheenRef} visible={false}>
              {[0, Math.PI].map((turn) => (
                <mesh key={turn} rotation-y={turn} position-z={turn ? -0.0235 : 0.0235} material={kit.sheen} renderOrder={3}>
                  <planeGeometry args={[CASE_W, CASE_H]} />
                </mesh>
              ))}
            </group>
            <group position={[BOOKLET_X, 0, 0]}>
              <mesh castShadow>
                <boxGeometry args={[BOOKLET_W, BOOKLET_H, 0.012]} />
                <meshStandardMaterial color="#d8d6d1" roughness={0.8} />
              </mesh>
              <mesh position-z={0.007} receiveShadow={receiveShadow}>
                <planeGeometry args={[BOOKLET_W, BOOKLET_H]} />
                <meshStandardMaterial ref={(material) => void (prints.current[1] = material)} map={art.cover} emissive="#ffffff" emissiveMap={art.cover} emissiveIntensity={0} roughness={0.55} />
              </mesh>
              {/* Inside of the booklet */}
              <group position-z={-0.007} rotation-y={Math.PI}>
                <mesh receiveShadow={receiveShadow}>
                  <planeGeometry args={[BOOKLET_W, BOOKLET_H]} />
                  {cd.kind === "project" && cd.image ? (
                    <meshStandardMaterial color="#efede8" roughness={0.8} />
                  ) : (
                    <meshStandardMaterial ref={(material) => void (prints.current[2] = material)} map={art.cover} emissive="#ffffff" emissiveMap={art.cover} emissiveIntensity={0} roughness={0.7} />
                  )}
                </mesh>
                {cd.kind === "project" && cd.image && showImage && (
                  <Suspense fallback={null}>
                    <InsideImage url={cd.image} />
                  </Suspense>
                )}
              </group>
            </group>
          </group>
        </group>
      </Pressable>

      <group
        ref={discRef}
        onPointerOver={(e) => {
          if (!active || loaded) return;
          e.stopPropagation();
          setCursor("pointer");
        }}
        onPointerOut={() => setCursor("")}
        onClick={(e) => {
          // While the disc is in a closed case, let the case take the click.
          if (!active || loaded) return;
          e.stopPropagation();
          setCursor("");
          load(index);
        }}
      >
        <group ref={spinRef}>
          <Disc label={art.disc} shadow={loaded} glow={(material) => void (prints.current[0] = material)} />
        </group>
      </group>
    </>
  );
}

export default memo(CdItem);
