import { useCallback, useEffect, useMemo, useState } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { canvasTexture } from "./art";
import { kit } from "./kit";
import { moved, setCursor } from "./layout";
import { contacts, email } from "./links";
import { mergeBoxes, type Box } from "./merge";
import Part from "./Part";

const SCREEN: [number, number] = [2.36, 1.77];
/** Top of the first row and height of each, as shares of the screen. */
const FIRST_ROW = 0.31;
const ROW = 0.15;

const screenTexture = (hovered: number | null) =>
  canvasTexture(960, 720, (g, w, h) => {
    const glow = g.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.68);
    glow.addColorStop(0, "#14304f");
    glow.addColorStop(1, "#071322");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.textBaseline = "middle";
    g.fillStyle = "#ffb45c";
    g.font = '92px "VT323"';
    g.fillText("CONTACT DAVID", 60, h * 0.15);
    g.fillRect(60, h * 0.235, w - 120, 5);
    contacts.forEach(({ label, detail }, i) => {
      const top = h * (FIRST_ROW + i * ROW);
      const on = hovered === i;
      if (on) {
        g.fillStyle = "#9fe8ff";
        g.fillRect(44, top, w - 88, h * ROW);
      }
      const y = top + (h * ROW) / 2;
      g.fillStyle = on ? "#071322" : "#9fe8ff";
      g.font = '74px "VT323"';
      g.textAlign = "left";
      g.fillText(label.toUpperCase(), 60, y);
      g.font = '56px "VT323"';
      g.textAlign = "right";
      g.fillText(detail, w - 60, y + 3);
      g.textAlign = "left";
    });
    // Scan lines
    g.fillStyle = "rgba(0,0,0,.22)";
    for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 2);
  });

const rowAt = (e: ThreeEvent<MouseEvent>) => {
  const row = Math.floor((1 - e.uv!.y - FIRST_ROW) / ROW);
  return row >= 0 && row < contacts.length ? row : null;
};

/** Flat picture bent outward like a tube. */
function tubeFace() {
  const geometry = new THREE.PlaneGeometry(...SCREEN, 32, 24);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) position.setZ(i, -0.05 * (position.getX(i) ** 2 + position.getY(i) ** 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** The back of the case: a box that narrows toward the rear. */
function shell() {
  const geometry = mergeBoxes([{ size: [2.86, 2.5, 2], at: [0, 0, -1], bevel: 0.22 }]);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const back = -position.getZ(i) / 2;
    const k = 1 - 0.42 * back ** 1.6;
    position.setX(i, position.getX(i) * k);
    // The top falls away more than the bottom
    const y = position.getY(i);
    position.setY(i, y > 0 ? y * k : y * (1 - 0.2 * back ** 1.6));
  }
  geometry.computeVertexNormals();
  return geometry;
}

const keys = () => {
  const boxes: Box[] = [];
  for (let row = 0; row < 5; row++) {
    const wide = row === 4;
    const widths = wide ? [0.24, 0.2, 0.24, 1.02, 0.24, 0.2, 0.24] : Array.from({ length: 14 }, (_, i) => (i === 13 && row > 0 ? 0.3 : 0.15) + (i === 0 ? row * 0.045 : 0));
    const gap = 0.022;
    const scale = (2.42 - gap * (widths.length - 1)) / widths.reduce((a, b) => a + b, 0);
    let x = -1.21;
    for (const width of widths) {
      const w = width * scale;
      boxes.push({ size: [w, 0.07, 0.15], at: [x + w / 2, 0.02 - row * 0.004, -0.36 + row * 0.175], bevel: 0.018 });
      x += w + gap;
    }
  }
  return mergeBoxes(boxes);
};

/** Turn-of-the-century all-in-one. The rows on its screen are links. Stands on y = 0. */
export default function Computer({ position, turn }: { position: [number, number, number]; turn: number }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const parts = useMemo(
    () => ({
      shell: shell(),
      face: tubeFace(),
      keys: keys(),
      // Four boxes around the tube
      bezel: mergeBoxes([
        { size: [3.06, 0.4, 0.34], at: [0, 1.13, 0], bevel: 0.07 },
        { size: [3.06, 0.62, 0.34], at: [0, -1.24, 0], bevel: 0.07 },
        { size: [0.36, 2.76, 0.335], at: [-1.35, -0.12, 0], bevel: 0.07 },
        { size: [0.36, 2.76, 0.335], at: [1.35, -0.12, 0], bevel: 0.07 },
      ]),
      dark: mergeBoxes([
        { size: [2.5, 1.95, 0.04], at: [0, 0, 0.02], bevel: 0.01 },
        // Disc slot and speaker slits
        { size: [1.05, 0.035, 0.02], at: [0, -1.12, 0.168], bevel: 0.004 },
        ...[-1, 1].flatMap((side) => [0, 1, 2, 3].map((i): Box => ({ size: [0.42, 0.018, 0.02], at: [side * 1.02, -1.16 - i * 0.05, 0.168], bevel: 0.004 }))),
        // Vents on top
        ...Array.from({ length: 9 }, (_, i): Box => ({ size: [0.05, 0.03, 0.62], at: [-0.6 + i * 0.15, 1.2, -0.62], bevel: 0.01, turn: [-0.12, 0, 0] })),
      ]),
    }),
    [],
  );
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts]);
  const screen = useMemo(() => screenTexture(hovered), [hovered]);
  useEffect(() => {
    invalidate();
    return () => screen.dispose();
  }, [screen, invalidate]);
  useEffect(() => moved({ gl, invalidate }, "desk"), [gl, invalidate]);

  const hover = useCallback((row: number | null) => {
    setHovered(row);
    setCursor(row === null ? "" : "pointer");
  }, []);

  const cream = <meshPhysicalMaterial color="#d8cfbd" roughness={0.42} clearcoat={0.3} normalMap={kit.leatherNormal} normalScale={FINE} />;
  return (
    <group position={position} rotation-y={turn}>
      <group position={[0, 1.6, 0]} rotation-x={-0.05}>
        <mesh geometry={parts.bezel} castShadow receiveShadow>
          {cream}
        </mesh>
        <mesh geometry={parts.shell} position-y={-0.13} castShadow receiveShadow>
          <meshPhysicalMaterial color="#12707a" roughness={0.24} clearcoat={1} clearcoatRoughness={0.1} />
        </mesh>
        <mesh geometry={parts.dark} material={kit.blackPlastic} />
        <mesh
          geometry={parts.face}
          position-z={0.14}
          onPointerMove={(e) => {
            e.stopPropagation();
            hover(rowAt(e));
          }}
          onPointerOut={() => hover(null)}
          onClick={(e) => {
            e.stopPropagation();
            const row = rowAt(e);
            if (row === null) return;
            const link = contacts[row];
            if (link === email) window.location.href = link.href;
            else window.open(link.href, "_blank", "noopener,noreferrer");
          }}
        >
          <meshPhysicalMaterial color="#000000" emissive="#ffffff" emissiveMap={screen} emissiveIntensity={0.95} roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} />
        </mesh>
        <mesh position={[0, -1.35, 0.172]}>
          <circleGeometry args={[0.03, 20]} />
          <meshBasicMaterial color={[0.5, 2.2, 0.6]} />
        </mesh>
      </group>
      <Part size={[1.7, 0.14, 1.5]} bevel={0.05} position={[0, 0.07, -0.75]}>
        {cream}
      </Part>
      {/* Light from the screen on the keys */}
      <group position={[0, 0.1, 1.02]} rotation-x={0.07}>
        <Part size={[2.62, 0.12, 1.04]} bevel={0.045} position={[0, -0.03, 0]} receiveShadow>
          <meshPhysicalMaterial color="#12707a" roughness={0.3} clearcoat={0.8} clearcoatRoughness={0.15} />
        </Part>
        <mesh geometry={parts.keys} position-y={0.04} castShadow receiveShadow>
          {cream}
        </mesh>
      </group>
    </group>
  );
}

const FINE = new THREE.Vector2(0.1, 0.1);
