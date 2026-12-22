import { canvasTexture } from "./art";
import { disc, LIKES, poly, type Item } from "./likes";
import { seeded } from "./random";

/* Stickers are drawn flat onto one transparent sheet per door. */

type Ctx = CanvasRenderingContext2D;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Magnet {
  x: number;
  y: number;
  color: string;
}

const FONT = '"Barlow Condensed"';
const MAGNETS = ["#e8b21e", "#d8d5cc", "#c4261d", "#1f8a70", "#20262c", "#ee7b30"];

const COLORS: [string, string][] = [
  ["#f3f0e6", "#1b1c1f"], ["#1b1c1f", "#f3f0e6"], ["#e9b11c", "#1b1c1f"], ["#d43a24", "#fff4e4"],
  ["#1f7a5c", "#f1f5e4"], ["#f3f0e6", "#c62d1d"], ["#ee7a2b", "#1f1408"], ["#2d2552", "#f6c0dc"], ["#8fd0d8", "#12313a"],
];

const plain = (skill: string) => skill.split(/ \(| \/ /)[0];

function skillSticker(name: string, n: number): Item {
  const text = plain(name).toUpperCase();
  const [back, ink] = COLORS[n % COLORS.length];
  const shape = n % 4;
  const long = text.length > 6;
  const w = Math.min(0.62 + text.length * 0.075, 1.6);
  const h = shape === 1 ? (long ? 0.62 : 0.8) : long ? 0.42 : 0.5;
  return {
    w: shape === 1 && !long ? 0.85 : w,
    h,
    draw: (g, pw, ph) => {
      g.fillStyle = back;
      g.beginPath();
      if (shape === 1) g.ellipse(pw / 2, ph / 2, pw / 2, ph / 2, 0, 0, 7);
      else if (shape === 3) [[0.09, 0], [1, 0], [0.91, 1], [0, 1]].forEach(([x, y]) => g.lineTo(x * pw, y * ph));
      else g.roundRect(0, 0, pw, ph, shape === 0 ? ph * 0.12 : ph / 2);
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = ph * 0.035;
      if (shape === 1) {
        g.beginPath();
        g.ellipse(pw / 2, ph / 2, pw * 0.45, ph * 0.42, 0, 0, 7);
        g.stroke();
      } else if (shape === 0) g.strokeRect(ph * 0.08, ph * 0.08, pw - ph * 0.16, ph * 0.84);
      let size = ph * (shape === 1 ? 0.46 : 0.64);
      g.font = `700 ${size}px ${FONT}`;
      const room = pw * (shape === 1 ? 0.76 : 0.82);
      size *= Math.min(1, room / g.measureText(text).width);
      g.font = `700 ${size}px ${FONT}`;
      g.fillStyle = ink;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, pw / 2, ph * 0.53);
    },
  };
}

/** Instant photo of a landscape. */
const photo = (n: number): Item => ({
  w: 0.8,
  h: 0.95,
  paper: true,
  draw: (g, w, h) => {
    g.fillStyle = "#f4f1e8";
    g.fillRect(0, 0, w, h);
    const [top, low, hill] = [["#f7b267", "#f25f5c", "#3d2645"], ["#8ecae6", "#fef3c7", "#2f6b4f"], ["#2b2d6e", "#c86fc9", "#151331"]][n % 3];
    const sky = g.createLinearGradient(0, 0, 0, h * 0.75);
    sky.addColorStop(0, top);
    sky.addColorStop(1, low);
    g.fillStyle = sky;
    g.fillRect(w * 0.08, h * 0.07, w * 0.84, h * 0.7);
    disc(g, w * 0.66, h * 0.3, w * 0.09, "#fff3cf");
    poly(g, hill, [[0.08, 0.77], [0.08, 0.6], [0.3, 0.42], [0.5, 0.62], [0.72, 0.5], [0.92, 0.64], [0.92, 0.77]].map(([x, y]) => [x * w, y * h]));
  },
});

function drawItem(g: Ctx, item: Item, scale: number) {
  const [w, h] = [item.w * scale, item.h * scale];
  const edge = item.paper ? 0 : Math.max(2, 0.032 * scale);
  const pad = Math.ceil(edge + 1);
  const art = document.createElement("canvas");
  art.width = Math.ceil(w) + pad * 2;
  art.height = Math.ceil(h) + pad * 2;
  const a = art.getContext("2d")!;
  a.translate(pad, pad);
  item.draw(a, w, h);
  const [x, y] = [-w / 2 - pad, -h / 2 - pad];
  if (item.paper) {
    g.shadowColor = "rgba(0,0,0,.45)";
    g.shadowBlur = 0.05 * scale;
    g.shadowOffsetY = 0.025 * scale;
    g.drawImage(art, x, y);
    g.shadowColor = "transparent";
    return;
  }
  // White die-cut border: the silhouette, stamped in a ring behind the art.
  const border = document.createElement("canvas");
  border.width = art.width;
  border.height = art.height;
  const b = border.getContext("2d")!;
  b.drawImage(art, 0, 0);
  b.globalCompositeOperation = "source-in";
  b.fillStyle = "#f6f4ee";
  b.fillRect(0, 0, border.width, border.height);
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    g.drawImage(border, x + Math.cos(angle) * edge, y + Math.sin(angle) * edge);
  }
  g.drawImage(art, x, y);
}

/** Paint knocked off around the edges, down to primer and bare steel, with a few scratches. */
function wear(g: Ctx, w: number, h: number, scale: number, random: ReturnType<typeof seeded>) {
  const chip = (x: number, y: number, r: number) => {
    for (const [size, color] of [[1.35, "rgba(15,10,8,.45)"], [1, "#8d8478"], [0.6, random() < 0.3 ? "#7a4526" : "#b3aca0"]] as const) {
      g.fillStyle = color;
      g.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const k = r * size * random(0.55, 1.2);
        g.lineTo((x + Math.cos(a) * k) * scale, (y + Math.sin(a) * k * 1.3) * scale);
      }
      g.fill();
    }
  };
  const edge = w * 0.012;
  for (let i = 0; i < 34; i++) {
    const r = 0.012 + random() ** 4 * 0.055;
    if (i % 3) chip(random() < 0.5 ? edge : w - edge, random(0, h), r);
    else chip(random(0, w), random() < 0.4 ? edge : h - edge, r);
  }
  for (let i = 0; i < 26; i++) {
    const [x, y, turn, length] = [random(0, w), random(0, h), random(-0.5, 0.5), 0.1 + random() ** 3 * 1.1];
    g.strokeStyle = i % 3 ? "rgba(225,215,200,.28)" : "rgba(10,8,8,.3)";
    g.lineWidth = random(0.6, 1.6);
    g.beginPath();
    g.moveTo(x * scale, y * scale);
    g.lineTo((x + Math.cos(turn) * length) * scale, (y + Math.sin(turn) * length) * scale);
    g.stroke();
  }
}

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Covers a w x h panel with stickers for the given skills, mixed with things David likes.
 * Coordinates run from the top left corner. Skills go on first, so all of them fit.
 */
export function stickerSheet({
  w,
  h,
  skills,
  avoid = [],
  seed,
  density,
  scale,
}: {
  w: number;
  h: number;
  skills: string[];
  avoid?: Rect[];
  seed: number;
  /** Likes added for each skill, at least. */
  density: number;
  /** Pixels per unit. */
  scale: number;
}) {
  const random = seeded(seed);
  const extras = Math.max(Math.round(skills.length * density), 14);
  const items = [
    ...skills.map((skill, i) => skillSticker(skill, i * 5 + seed * 2)),
    ...Array.from({ length: extras }, (_, i) =>
      i % 6 === 4 ? photo(seed + i) : LIKES[(seed * 5 + i * 3) % LIKES.length],
    ),
  ];
  const taken: Rect[] = [...avoid];
  const placed: { item: Item; x: number; y: number; tilt: number }[] = [];
  for (const original of items) {
    const isSkill = placed.length < skills.length;
    for (let attempt = 0; attempt < 400; attempt++) {
      // Extras shrink to fit what is left, and may tuck a corner under their neighbor.
      const size = isSkill ? 1 : 1 - (attempt / 400) * 0.45;
      const item = { ...original, w: original.w * size, h: original.h * size };
      const gap = isSkill ? 0.03 : -0.07;
      const rect = {
        x: random(0.05, Math.max(0.05, w - item.w - 0.05)),
        y: random(0.05, h - item.h - 0.05),
        w: item.w + gap,
        h: item.h + gap,
      };
      if (taken.some((other) => overlaps(rect, other))) continue;
      taken.push(rect);
      placed.push({ item, x: rect.x + item.w / 2, y: rect.y + item.h / 2, tilt: random(-0.13, 0.13) });
      break;
    }
  }
  const texture = canvasTexture(Math.round(w * scale), Math.round(h * scale), (g) => {
    wear(g, w, h, scale, random);
    // Skills go on last, on top
    for (const { item, x, y, tilt } of [...placed].reverse()) {
      g.save();
      g.translate(x * scale, y * scale);
      g.rotate(item.w > 1.2 ? tilt * 0.5 : tilt);
      drawItem(g, item, scale);
      g.restore();
    }
  });
  const magnets: Magnet[] = placed
    .filter(({ item }) => item.paper)
    .map(({ item, x, y }, i) => ({ x, y: y - item.h * 0.4, color: MAGNETS[(seed + i) % MAGNETS.length] }));
  return { texture, magnets };
}
