import { canvasTexture } from "./art";
import { disc, LIKES, type Item } from "./likes";
import { icons } from "./models";
import { photoImage, TRIP_PHOTOS } from "./pictures";
import { seeded } from "./random";

/* Stickers are drawn flat onto one transparent sheet per panel. */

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

const MAGNETS = ["#e8b21e", "#d8d5cc", "#c4261d", "#1f8a70", "#20262c", "#ee7b30"];

/** A tool's logo, cut out along its edge. */
function logoSticker(name: string): Item | null {
  const image = icons.get(name);
  if (!image) return null;
  const aspect = image.width / image.height;
  // About the same area for tall, wide and square logos
  const h = Math.min(0.66, 0.6 / Math.sqrt(aspect));
  return { w: h * aspect, h, draw: (g, w, height) => g.drawImage(image, 0, 0, w, height) };
}

const SKIES = [
  ["#f7b267", "#f25f5c", "#3d2645"], ["#8ecae6", "#fef3c7", "#2f6b4f"], ["#2b2d6e", "#c86fc9", "#151331"], ["#5fb3b3", "#f6e7b4", "#1f4d58"],
  ["#f2a7a0", "#fbe3b9", "#6e3b52"], ["#1d3b5c", "#e9835e", "#101b2b"], ["#9fd0a8", "#f4f0cf", "#3c5a2a"], ["#c9d6e8", "#f3efe6", "#54627c"],
];
/** Instant photo from a trip, or a landscape until there is one. Each number is a different picture. */
const photo = (n: number): Item => ({
  w: 1.28,
  h: 1.5,
  paper: true,
  draw: (g, w, h) => {
    g.fillStyle = "#f4f1e8";
    g.fillRect(0, 0, w, h);
    const [x, y, pw, ph] = [w * 0.07, h * 0.06, w * 0.86, h * 0.75];
    const image = photoImage(TRIP_PHOTOS[n]);
    if (image) {
      drawCover(g, image, x, y, pw, ph);
      return;
    }
    const [top, low, hill] = SKIES[n % SKIES.length];
    const sky = g.createLinearGradient(0, y, 0, y + ph);
    sky.addColorStop(0, top);
    sky.addColorStop(1, low);
    g.fillStyle = sky;
    g.fillRect(x, y, pw, ph);
    disc(g, x + pw * (0.25 + ((n * 0.31) % 0.55)), y + ph * (0.28 + ((n * 0.17) % 0.2)), w * 0.085, "#fff3cf");
    g.save();
    g.beginPath();
    g.rect(x, y, pw, ph);
    g.clip();
    for (let layer = 0; layer < 3; layer++) {
      g.globalAlpha = 0.45 + layer * 0.27;
      g.fillStyle = hill;
      g.beginPath();
      g.moveTo(x, y + ph);
      for (let k = 0; k <= 40; k++) {
        const t = k / 40;
        const peak = n % 2 ? Math.abs(Math.sin(t * (5 + n) + layer * 1.9 + n)) : Math.sin(t * (4 + n * 0.7) + layer * 2.3 + n) * 0.5 + 0.5;
        g.lineTo(x + t * pw, y + ph * (0.6 + layer * 0.14 - peak * 0.2));
      }
      g.lineTo(x + pw, y + ph);
      g.fill();
    }
    g.restore();
  },
});

/** Fills a box with a photo, cropping what doesn't fit. */
export function drawCover(g: Ctx, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const [sw, sh] = [w / scale, h / scale];
  g.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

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

/** What goes on one panel. Every sticker in the room is used once. */
export interface Stickers {
  logos: string[];
  /** Positions in LIKES. */
  likes?: number[];
  /** Numbers of trip photos, held up by magnets. */
  photos?: number[];
}

/** Lays the stickers out over a w x h panel, as far from each other as they fit. Coordinates run from the top left corner. */
export function stickerSheet({ w, h, stickers, avoid = [], seed, scale }: { w: number; h: number; stickers: Stickers; avoid?: Rect[]; seed: number; /** Pixels per unit. */ scale: number }) {
  const random = seeded(seed);
  const items = [...(stickers.photos ?? []).map(photo), ...(stickers.likes ?? []).map((i) => LIKES[i]), ...stickers.logos.map(logoSticker).filter((item) => item !== null)];
  /** Clear distance between two boxes. */
  const gap = (a: Rect, b: Rect) => Math.hypot(Math.max(0, b.x - a.x - a.w, a.x - b.x - b.w), Math.max(0, b.y - a.y - a.h, a.y - b.y - b.h));
  /** One way to arrange them, with the stickers at `size`. Leaves out what doesn't fit. */
  const arrange = (size: number) => {
    const taken: Rect[] = [...avoid];
    const placed: { item: Item; x: number; y: number; tilt: number }[] = [];
    for (const full of items) {
      const item = full.paper ? full : { ...full, w: full.w * size, h: full.h * size };
      let best: { rect: Rect; room: number } | null = null;
      for (let attempt = 0; attempt < 500; attempt++) {
        const rect = { x: random(0.14, Math.max(0.14, w - item.w - 0.14)), y: random(0.14, h - item.h - 0.14), w: item.w, h: item.h };
        if (taken.some((other) => overlaps(rect, other))) continue;
        const room = Math.min(...placed.map((_, i) => gap(rect, taken[avoid.length + i])), 9) + random(0, 0.15);
        if (!best || room > best.room) best = { rect, room };
      }
      if (!best) continue;
      const { rect } = best;
      taken.push(rect);
      placed.push({ item, x: rect.x + item.w / 2, y: rect.y + item.h / 2, tilt: random(-0.13, 0.13) });
    }
    return placed;
  };
  // Crowded doors take a few tries, with slightly smaller stickers each time
  let placed = arrange(1);
  for (let size = 0.99; placed.length < items.length && size > 0.72; size -= 0.015) {
    const next = arrange(size);
    if (next.length > placed.length) placed = next;
  }
  const texture = canvasTexture(Math.round(w * scale), Math.round(h * scale), (g) => {
    wear(g, w, h, scale, random);
    for (const { item, x, y, tilt } of placed) {
      g.save();
      g.translate(x * scale, y * scale);
      g.rotate(tilt);
      drawItem(g, item, scale);
      g.restore();
    }
  });
  const magnets: Magnet[] = placed
    .filter(({ item }) => item.paper)
    .map(({ item, x, y }, i) => ({ x, y: y - item.h * 0.43, color: MAGNETS[(seed + i) % MAGNETS.length] }));
  return { texture, magnets };
}
