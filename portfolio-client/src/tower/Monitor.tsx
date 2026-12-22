import { useCallback, useEffect, useMemo, useState } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { canvasTexture } from "./art";
import { kit } from "./kit";
import { setCursor } from "./layout";
import { contacts, email } from "./links";
import Part from "./Part";

const [W, H] = [6.1, 3.5];
const [PW, PH] = [1920, 1100];
const FONT = '"Barlow Condensed"';

type Ctx = CanvasRenderingContext2D;
type Rect = [x: number, y: number, w: number, h: number];

interface Spot {
  label: string;
  at: Rect;
  open: () => void;
}

/** Everything on the screen that can be pressed. */
const SPOTS: Spot[] = [
  { label: "More about me", at: [826, 600, 560, 128], open: () => document.getElementById("about")?.scrollIntoView() },
  ...contacts.map((link, i) => ({
    label: link.label,
    at: [110 + i * 435, 876, 395, 164] as Rect,
    open: () => {
      if (link === email) window.location.href = link.href;
      else window.open(link.href, "_blank", "noopener,noreferrer");
    },
  })),
];

const FACTS = ["Software engineer in Atlanta", "Application Developer at Cummins", "Computer Science, Georgia State"];

const box = (g: Ctx, [x, y, w, h]: Rect, color: string, radius = 14) => {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, radius);
  g.fill();
};

/** Dusk over hills. */
function wallpaper(g: Ctx) {
  const sky = g.createLinearGradient(0, 0, 0, PH);
  ["#12343b", "#2f6a68", "#e0a45c"].forEach((c, i) => sky.addColorStop([0, 0.5, 0.95][i], c));
  g.fillStyle = sky;
  g.fillRect(0, 0, PW, PH);
  ["#22575a", "#174347", "#0d2d32"].forEach((color, i) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, PH);
    for (let x = 0; x <= PW; x += 20) g.lineTo(x, 700 + i * 110 + Math.sin(x / (330 - i * 50) + i * 2.1) * (80 - i * 15));
    g.lineTo(PW, PH);
    g.fill();
  });
}

const screenTexture = (hovered: number | null) =>
  canvasTexture(PW, PH, (g) => {
    wallpaper(g);
    g.textBaseline = "middle";

    // The "about me" window
    box(g, [118, 72, 1700, 740], "rgba(0,0,0,.35)", 22);
    box(g, [110, 56, 1700, 740], "#efe7d8", 20);
    g.save();
    g.beginPath();
    g.roundRect(110, 56, 1700, 740, 20);
    g.clip();
    g.fillStyle = "#c9c4b8";
    g.fillRect(110, 56, 1700, 88);
    g.restore();
    g.fillStyle = "#2a2521";
    g.font = `700 60px ${FONT}`;
    g.fillText("About me", 150, 104);
    ["#8f8a80", "#8f8a80", "#d9502f"].forEach((color, i) => box(g, [1620 + i * 58, 80, 40, 40], color, 8));

    g.drawImage(kit.portrait.image as CanvasImageSource, 150, 184, 600, 572);

    g.fillStyle = "#1f1a17";
    g.font = `700 168px ${FONT}`;
    g.fillText("David Salas", 820, 270);
    g.font = `600 84px ${FONT}`;
    g.fillStyle = "#453c35";
    FACTS.forEach((fact, i) => g.fillText(fact, 826, 388 + i * 82, 940));

    SPOTS.forEach(({ label, at }, i) => {
      const [x, y, w, h] = at;
      const on = hovered === i;
      const main = i === 0;
      box(g, at, on ? "#f59a4a" : main ? "#231b16" : "#efe7d8", main ? 14 : 24);
      g.fillStyle = main && !on ? "#f0e6d6" : "#231b16";
      g.font = `700 ${main ? 80 : 96}px ${FONT}`;
      g.textAlign = "center";
      g.fillText(label, x + w / 2, y + h / 2 + 6);
      g.textAlign = "left";
    });
  });

const spotAt = (e: ThreeEvent<MouseEvent>) => {
  const [x, y] = [e.uv!.x * PW, (1 - e.uv!.y) * PH];
  const i = SPOTS.findIndex(({ at }) => x > at[0] && x < at[0] + at[2] && y > at[1] && y < at[1] + at[3]);
  return i < 0 ? null : i;
};

/** Slim monitor with a light bar. It shows an about me, and its buttons work. Stands on y = 0. */
export default function Monitor({ position }: { position: [number, number, number] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const invalidate = useThree((state) => state.invalidate);
  const screen = useMemo(() => screenTexture(hovered), [hovered]);
  useEffect(() => {
    invalidate();
    return () => screen.dispose();
  }, [screen, invalidate]);
  const hover = useCallback((spot: number | null) => {
    setHovered(spot);
    setCursor(spot === null ? "" : "pointer");
  }, []);

  return (
    <group position={position}>
      <Part size={[2.1, 0.05, 1.1]} bevel={0.02} position={[0, 0.025, -0.05]} material={kit.blackSteel} />
      <Part size={[0.5, 1.6, 0.14]} bevel={0.03} position={[0, 0.8, -0.3]} material={kit.blackSteel} />
      <group position={[0, 0.42 + H / 2, 0]}>
        <Part size={[W + 0.1, H + 0.12, 0.09]} bevel={0.03} material={kit.blackPlastic} />
        <Part size={[W * 0.6, H * 0.6, 0.16]} bevel={0.06} position={[0, -0.2, -0.1]} material={kit.blackPlastic} />
        <mesh
          position={[0, 0.01, 0.047]}
          onPointerMove={(e) => {
            e.stopPropagation();
            hover(spotAt(e));
          }}
          onPointerOut={() => hover(null)}
          onClick={(e) => {
            e.stopPropagation();
            const spot = spotAt(e);
            if (spot === null) return;
            // The camera may move off without the mouse moving
            hover(null);
            SPOTS[spot].open();
          }}
        >
          <planeGeometry args={[W, H]} />
          <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={screen} emissiveIntensity={0.85} roughness={0.35} />
        </mesh>
        {/* Light bar */}
        <mesh position={[0, H / 2 + 0.17, 0.1]} rotation-z={Math.PI / 2} material={kit.blackSteel} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 4.9, 24]} />
        </mesh>
        <Part size={[0.4, 0.26, 0.3]} bevel={0.05} position={[0, H / 2 + 0.17, 0]} material={kit.blackPlastic} />
        <mesh position={[0, H / 2 + 0.085, 0.12]} rotation-x={Math.PI / 2}>
          <planeGeometry args={[4.6, 0.07]} />
          <meshBasicMaterial color={[2.4, 1.7, 1]} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}
