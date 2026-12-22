import { useCallback, useEffect, useMemo, useState } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { canvasTexture } from "./art";
import { kit } from "./kit";
import { setCursor } from "./layout";
import { contacts, email } from "./links";
import Part from "./Part";

const [W, H] = [6.1, 3.5];
/** Where the links start and how tall each is, as shares of the screen. */
const LEFT = 0.47;
const FIRST_ROW = 0.37;
const ROW = 0.132;

const FONT = '"Barlow Condensed"';

const screenTexture = (hovered: number | null) =>
  canvasTexture(1920, 1100, (g, w, h) => {
    g.fillStyle = "#0b2fb0";
    g.fillRect(0, 0, w, h);
    // David's photo printed in blue ink
    const photo = document.createElement("canvas");
    photo.width = photo.height = h;
    const p = photo.getContext("2d")!;
    p.filter = "grayscale(1) contrast(1.15)";
    p.drawImage(kit.portrait.image as CanvasImageSource, 0, 0, h, h);
    p.filter = "none";
    p.globalCompositeOperation = "multiply";
    p.fillStyle = "#3f74ff";
    p.fillRect(0, 0, h, h);
    p.globalCompositeOperation = "screen";
    p.fillStyle = "#04124f";
    p.fillRect(0, 0, h, h);
    // Fade into the background on the right
    p.globalCompositeOperation = "destination-in";
    const fade = p.createLinearGradient(h * 0.62, 0, h * 0.95, 0);
    fade.addColorStop(0, "#000");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    p.fillStyle = fade;
    p.fillRect(0, 0, h, h);
    const back = g.createLinearGradient(0, 0, w, h);
    ["#2a5cf0", "#1238c4", "#081c78"].forEach((c, i) => back.addColorStop(i / 2, c));
    g.fillStyle = back;
    g.fillRect(0, 0, w, h);
    g.drawImage(photo, -h * 0.04, 0);

    const x = w * LEFT + 34;
    g.textBaseline = "middle";
    g.fillStyle = "#f4f7ff";
    g.font = `700 190px ${FONT}`;
    g.fillText("DAVID SALAS", x, h * 0.21);
    contacts.forEach(({ label, detail }, i) => {
      const top = h * (FIRST_ROW + i * ROW);
      const on = hovered === i;
      if (on) {
        g.fillStyle = "#f4f7ff";
        g.beginPath();
        g.roundRect(w * LEFT, top + 6, w * (0.965 - LEFT), h * ROW - 12, 12);
        g.fill();
      }
      const y = top + (h * ROW) / 2 + 4;
      g.fillStyle = on ? "#0b2fb0" : "#f4f7ff";
      g.font = `700 88px ${FONT}`;
      g.fillText(label, x, y);
      g.font = `600 60px ${FONT}`;
      g.fillStyle = on ? "#0b2fb0" : "#b9ccff";
      g.textAlign = "right";
      g.fillText(detail, w * 0.965 - 34, y + 3);
      g.textAlign = "left";
    });
  });

const rowAt = (e: ThreeEvent<MouseEvent>) => {
  const { x, y } = e.uv!;
  const row = Math.floor((1 - y - FIRST_ROW) / ROW);
  return x > LEFT && row >= 0 && row < contacts.length ? row : null;
};

/** Slim monitor with a light bar. The rows on its screen are links. Stands on y = 0. */
export default function Monitor({ position }: { position: [number, number, number] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const invalidate = useThree((state) => state.invalidate);
  const screen = useMemo(() => screenTexture(hovered), [hovered]);
  useEffect(() => {
    invalidate();
    return () => screen.dispose();
  }, [screen, invalidate]);
  const hover = useCallback((row: number | null) => {
    setHovered(row);
    setCursor(row === null ? "" : "pointer");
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
