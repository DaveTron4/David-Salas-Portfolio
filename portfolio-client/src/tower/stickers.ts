import { canvasTexture } from "./art";
import { seeded } from "./random";

/* Stickers are drawn flat onto one transparent sheet per door. */

type Ctx = CanvasRenderingContext2D;
/** Draws inside a box of w x h pixels. */
type Draw = (g: Ctx, w: number, h: number) => void;

interface Item {
  w: number;
  h: number;
  draw: Draw;
  /** Paper held up by a magnet, rather than a sticker. */
  paper?: boolean;
}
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

const disc = (g: Ctx, x: number, y: number, r: number, fill?: string) => {
  if (fill) g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
const poly = (g: Ctx, fill: string, points: number[][]) => {
  g.fillStyle = fill;
  g.beginPath();
  points.forEach(([x, y]) => g.lineTo(x, y));
  g.fill();
};
const round = (g: Ctx, fill: string, x: number, y: number, w: number, h: number, r: number) => {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
/** Pixel art from rows of palette digits; a space is empty. */
const pixels =
  (rows: string[], palette: string[]): Draw =>
  (g, w, h) => {
    const s = Math.min(w / rows[0].length, h / rows.length);
    rows.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c === " ") return;
        g.fillStyle = palette[Number(c)];
        g.fillRect(x * s, y * s, s + 0.5, s + 0.5);
      }),
    );
  };

/** Games, anime and music, without any one title's artwork. */
const LIKES: Item[] = [
  { w: 1, h: 0.68, draw: (g, w, h) => {
    round(g, "#2b2f3a", 0, h * 0.14, w, h * 0.58, h * 0.28);
    disc(g, w * 0.2, h * 0.7, h * 0.29);
    disc(g, w * 0.8, h * 0.7, h * 0.29);
    g.fillStyle = "#e9e7e0";
    g.fillRect(w * 0.14, h * 0.38, w * 0.2, h * 0.1);
    g.fillRect(w * 0.205, h * 0.28, w * 0.07, h * 0.3);
    [["#e23b2e", 0.86, 0.42], ["#f0b51f", 0.78, 0.55], ["#2f9e5b", 0.78, 0.29], ["#3b78d8", 0.7, 0.42]].forEach(([c, x, y]) =>
      disc(g, w * Number(x), h * Number(y), h * 0.068, String(c)));
  } },
  { w: 0.66, h: 0.58, draw: pixels([" 00   00 ", "0110 0110", "121101110", "121111110", "111111110", " 0111110 ", "  01110  ", "   010   "], ["#3a0a12", "#e8283c", "#ffffff"]) },
  { w: 0.8, h: 0.8, draw: (g, w) => {
    for (let i = 0; i < 5; i++) {
      g.save();
      g.translate(w / 2, w / 2);
      g.rotate((i / 5) * Math.PI * 2);
      g.fillStyle = "#f59ab5";
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-w * 0.3, -w * 0.2, -w * 0.18, -w * 0.5, -w * 0.05, -w * 0.48);
      g.lineTo(0, -w * 0.4);
      g.lineTo(w * 0.05, -w * 0.48);
      g.bezierCurveTo(w * 0.18, -w * 0.5, w * 0.3, -w * 0.2, 0, 0);
      g.fill();
      g.restore();
    }
    disc(g, w / 2, w / 2, w * 0.08, "#c93a63");
  } },
  { w: 0.72, h: 0.95, draw: (g, w, h) => {
    round(g, "#7b5cc4", 0, 0, w, h, w * 0.1);
    round(g, "#24202e", w * 0.1, h * 0.07, w * 0.8, h * 0.42, w * 0.04);
    round(g, "#a9c46c", w * 0.2, h * 0.12, w * 0.6, h * 0.32, 2);
    g.fillStyle = "#24202e";
    g.fillRect(w * 0.12, h * 0.68, w * 0.32, h * 0.07);
    g.fillRect(w * 0.24, h * 0.595, w * 0.09, h * 0.24);
    disc(g, w * 0.82, h * 0.66, w * 0.085, "#e8b21e");
    disc(g, w * 0.63, h * 0.76, w * 0.085);
  } },
  { w: 0.95, h: 0.8, draw: (g, w, h) => {
    disc(g, w / 2, h * 0.34, h * 0.3, "#fff6df");
    g.strokeStyle = "#e9b44c";
    g.lineWidth = h * 0.04;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(w * 0.24, h * (0.28 + i * 0.05));
      g.bezierCurveTo(w * 0.4, h * (0.16 + i * 0.05), w * 0.6, h * (0.42 + i * 0.05), w * 0.78, h * (0.26 + i * 0.05));
      g.stroke();
    }
    disc(g, w * 0.36, h * 0.34, h * 0.12, "#f8f3ea");
    disc(g, w * 0.36, h * 0.34, h * 0.06, "#ee8a1d");
    disc(g, w * 0.64, h * 0.34, h * 0.1, "#f6d5d8");
    g.fillStyle = "#c4261d";
    g.beginPath();
    g.moveTo(w * 0.05, h * 0.46);
    g.lineTo(w * 0.95, h * 0.46);
    g.quadraticCurveTo(w * 0.86, h, w * 0.62, h);
    g.lineTo(w * 0.38, h);
    g.quadraticCurveTo(w * 0.14, h, w * 0.05, h * 0.46);
    g.fill();
    g.fillStyle = "#f3e9d6";
    g.fillRect(w * 0.12, h * 0.58, w * 0.76, h * 0.05);
  } },
  { w: 0.9, h: 0.9, draw: (g, w) => {
    disc(g, w / 2, w / 2, w / 2, "#cfd6de");
    ["#f2a7c3", "#a7d8f2", "#f7e6a0", "#b8f0c8"].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(w / 2, w / 2);
      g.arc(w / 2, w / 2, w * 0.47, i * 1.57 + 0.4, i * 1.57 + 0.95);
      g.fill();
    });
    disc(g, w / 2, w / 2, w * 0.17, "#f4f5f6");
    disc(g, w / 2, w / 2, w * 0.07, "#4d5560");
  } },
  { w: 0.5, h: 0.95, draw: (g, w, h) => poly(g, "#f4c21a", [[w * 0.6, 0], [0, h * 0.56], [w * 0.42, h * 0.56], [w * 0.24, h], [w, h * 0.38], [w * 0.56, h * 0.38], [w * 0.95, 0]]) },
  { w: 1.05, h: 0.7, draw: (g, w, h) => {
    round(g, "#f0ece0", 0, 0, w, h, w * 0.05);
    round(g, "#e2512a", w * 0.06, h * 0.08, w * 0.88, h * 0.56, w * 0.03);
    g.fillStyle = "#f4b93a";
    g.fillRect(w * 0.06, h * 0.2, w * 0.88, h * 0.09);
    round(g, "#20242a", w * 0.2, h * 0.32, w * 0.6, h * 0.24, h * 0.12);
    disc(g, w * 0.32, h * 0.44, h * 0.09, "#f0ece0");
    disc(g, w * 0.68, h * 0.44, h * 0.09);
    poly(g, "#20242a", [[w * 0.24, h], [w * 0.3, h * 0.76], [w * 0.7, h * 0.76], [w * 0.76, h]]);
  } },
  { w: 0.7, h: 0.8, draw: pixels(["   33   ", "   00   ", "   44   ", "  0440  ", " 044440 ", "01111110", "01211110", "01111110", " 011110 ", "  0000  "], ["#1c2433", "#e0319b", "#ffd0ec", "#a8713a", "#d9f1f7"]) },
  { w: 0.95, h: 0.95, draw: (g, w) => {
    // Night-drive sunset
    g.save();
    g.beginPath();
    g.arc(w / 2, w / 2, w / 2, 0, 7);
    g.clip();
    const sky = g.createLinearGradient(0, 0, 0, w);
    sky.addColorStop(0, "#2a1a5e");
    sky.addColorStop(0.6, "#e8447a");
    sky.addColorStop(1, "#ffb35c");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, w);
    disc(g, w / 2, w * 0.55, w * 0.26, "#ffe28a");
    poly(g, "#1b1140", [[0, w * 0.72], [w * 0.25, w * 0.52], [w * 0.45, w * 0.7], [w * 0.7, w * 0.48], [w, w * 0.74], [w, w], [0, w]]);
    g.restore();
  } },
  { w: 0.85, h: 0.75, draw: (g, w, h) => {
    // Cat
    poly(g, "#22252b", [[w * 0.1, h * 0.5], [w * 0.12, 0], [w * 0.38, h * 0.2], [w * 0.62, h * 0.2], [w * 0.88, 0], [w * 0.9, h * 0.5]]);
    g.beginPath();
    g.ellipse(w / 2, h * 0.58, w * 0.44, h * 0.42, 0, 0, 7);
    g.fill();
    for (const x of [0.33, 0.67]) {
      disc(g, w * x, h * 0.52, h * 0.12, "#f2d23c");
      g.fillStyle = "#111";
      g.fillRect(w * x - w * 0.015, h * 0.43, w * 0.03, h * 0.18);
    }
    poly(g, "#f08ba4", [[w * 0.46, h * 0.68], [w * 0.54, h * 0.68], [w * 0.5, h * 0.74]]);
  } },
  { w: 0.35, h: 1.25, draw: (g, w, h) => {
    // Sword
    poly(g, "#dfe5ea", [[w * 0.5, 0], [w * 0.68, h * 0.1], [w * 0.64, h * 0.66], [w * 0.36, h * 0.66], [w * 0.36, h * 0.08]]);
    g.fillStyle = "#d9a529";
    g.fillRect(0, h * 0.66, w, h * 0.045);
    round(g, "#a3182a", w * 0.33, h * 0.705, w * 0.34, h * 0.28, w * 0.08);
    g.fillStyle = "#f1e4cf";
    for (let i = 0; i < 4; i++) g.fillRect(w * 0.42, h * (0.73 + i * 0.065), w * 0.16, h * 0.025);
  } },
  { w: 0.8, h: 0.85, draw: (g, w, h) => {
    // Twenty-sided die
    const [x, y, r] = [w / 2, h / 2, w * 0.5];
    const at = (a: number, k: number) => [x + Math.sin(a) * r * k, y - Math.cos(a) * r * k];
    const hex = Array.from({ length: 6 }, (_, i) => at((i * Math.PI) / 3, 1));
    const tri = [0, 1, 2].map((i) => at((i * Math.PI * 2) / 3, 0.62));
    poly(g, "#0f6b6b", hex);
    poly(g, "#17a39a", tri);
    g.strokeStyle = "#e8f7f2";
    g.lineWidth = w * 0.02;
    hex.forEach((p, i) => {
      const near = i % 2 ? [tri[(i - 1) / 2], tri[((i + 1) / 2) % 3]] : [tri[i / 2]];
      near.forEach((t) => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(t[0], t[1]); g.stroke(); });
    });
    g.fillStyle = "#fff";
    g.font = `700 ${w * 0.3}px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("20", x, y + h * 0.02);
  } },
  { w: 0.85, h: 0.85, draw: (g, w) => {
    disc(g, w / 2, w / 2, w / 2, "#ffcf33");
    disc(g, w * 0.35, w * 0.4, w * 0.055, "#22201a");
    disc(g, w * 0.65, w * 0.4, w * 0.055);
    g.strokeStyle = "#22201a";
    g.lineWidth = w * 0.05;
    g.lineCap = "round";
    g.beginPath();
    g.arc(w / 2, w * 0.5, w * 0.27, 0.35, Math.PI - 0.35);
    g.stroke();
  } },
];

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
      i % 4 === 1 ? photo(seed + i) : LIKES[(seed * 5 + i * 3) % LIKES.length],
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
