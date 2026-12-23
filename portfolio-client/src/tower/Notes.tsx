import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { canvasTexture, noise } from "./art";
import { pointsOf, type Job } from "./jobs";
import { seeded } from "./random";

const HAND = '"Covered By Your Grace"';
const PAPER = ["#f6d64a", "#f58f7c", "#9fd8b4", "#f7b04a", "#a9cdf0"];
const INK = "#231d18";
/** Pixels per unit. */
const SCALE = 230;
const PAD = 0.14;

const measure = document.createElement("canvas").getContext("2d")!;
/** Smaller writing for words that are wider than the note. */
function fit(text: string, size: number, width: number) {
  measure.font = `${size * SCALE}px ${HAND}`;
  const widest = Math.max(...text.split(" ").map((word) => measure.measureText(word).width)) / SCALE;
  return size * Math.min(1, width / widest);
}
function wrap(text: string, size: number, width: number) {
  measure.font = `${size * SCALE}px ${HAND}`;
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const longer = line ? `${line} ${word}` : word;
    if (measure.measureText(longer).width > width * SCALE && line) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  return [...lines, line];
}

interface Note {
  lines: { text: string; size: number }[];
  w: number;
  h: number;
  /** Offset from the middle of the door. */
  x: number;
  y: number;
  turn: number;
  color: string;
}

const LEADING = 1.02;
const heightOf = (lines: Note["lines"]) => lines.reduce((sum, { size }) => sum + size * LEADING, 0) + PAD * 2.2;

/** Fits the job onto notes down the door: who and what, when, then one point each. */
function layOut(job: Job, w: number, h: number): Note[] {
  const random = seeded(job.plate.length * 7 + job.date.length);
  const points = pointsOf(job);
  // Shrink the writing until everything fits
  for (let size = 0.25; ; size -= 0.01) {
    const text = (t: string, wanted: number, width: number) => {
      const s = fit(t, wanted, width - PAD * 2);
      return wrap(t, s, width - PAD * 2).map((line) => ({ text: line, size: s }));
    };
    const heads = [
      { w: w * 0.62, lines: [...text(job.position, size * 1.35, w * 0.62), ...text(job.company, size, w * 0.62)] },
      { w: w * 0.34, lines: text(job.date.replace(" – ", " to "), size * 1.1, w * 0.34) },
    ];
    const notes = points.map((point) => ({ w: w * 0.9, lines: text(point, size, w * 0.9) }));
    const top = Math.max(...heads.map(({ lines }) => heightOf(lines)), 1);
    const total = top + notes.reduce((sum, { lines }) => sum + heightOf(lines), 0);
    const gap = (h - total) / (notes.length + 1);
    if (gap < 0.12 && size > 0.13) continue;
    const spread = Math.min(gap, 0.4);
    const placed: Note[] = heads.map(({ w: nw, lines }, i) => ({
      lines, w: nw, h: i ? heightOf(lines) : top, x: i ? w / 2 - nw / 2 : -w / 2 + nw / 2, y: h / 2 - (i ? heightOf(lines) / 2 + 0.06 : top / 2), turn: random(-0.05, 0.05), color: PAPER[i],
    }));
    let y = h / 2 - top - spread;
    notes.forEach(({ w: nw, lines }, i) => {
      const nh = heightOf(lines);
      placed.push({ lines, w: nw, h: nh, x: ((i % 2 ? 1 : -1) * (w - nw)) / 2, y: y - nh / 2, turn: random(-0.03, 0.03), color: PAPER[(i + 2) % PAPER.length] });
      y -= nh + spread;
    });
    return placed;
  }
}

function StickyNote({ note, layer }: { note: Note; layer: number }) {
  const { lines, w, h, x, y, turn, color } = note;
  const { texture, sheet } = useMemo(() => {
    const texture = canvasTexture(Math.round(w * SCALE), Math.round(h * SCALE), (g, pw, ph) => {
      g.fillStyle = color;
      g.fillRect(0, 0, pw, ph);
      // The glued strip shows a little darker
      g.fillStyle = "rgba(0,0,0,.06)";
      g.fillRect(0, 0, pw, 0.16 * SCALE);
      noise(g, pw, ph, 5, 5, 0.1);
      g.fillStyle = INK;
      g.textBaseline = "alphabetic";
      let at = PAD * SCALE;
      for (const { text, size } of lines) {
        at += size * LEADING * SCALE;
        g.font = `${size * SCALE}px ${HAND}`;
        g.fillText(text, PAD * SCALE, at - size * 0.18 * SCALE);
      }
    });
    // The bottom edge curls off the door
    const sheet = new THREE.PlaneGeometry(w, h, 1, 10);
    const p = sheet.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.16 * Math.max(0, 0.5 - p.getY(i) / h) ** 2.4);
    sheet.computeVertexNormals();
    return { texture, sheet };
  }, [lines, w, h, color]);
  useEffect(
    () => () => {
      texture.dispose();
      sheet.dispose();
    },
    [texture, sheet],
  );
  return (
    <mesh geometry={sheet} position={[x, y, 0.012 + layer * 0.004]} rotation-z={turn} castShadow receiveShadow>
      <meshStandardMaterial map={texture} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Everything about one job, written on sticky notes over a w x h area centered on the origin. */
export default function Notes({ job, w, h }: { job: Job; w: number; h: number }) {
  const notes = useMemo(() => layOut(job, w, h), [job, w, h]);
  return notes.map((note, i) => <StickyNote key={i} note={note} layer={i} />);
}
