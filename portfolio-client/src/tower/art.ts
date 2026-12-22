import * as THREE from "three";
import type { Cd, Pattern } from "./cds";

const FONT = "Barlow Condensed";
const FONT_LCD = "VT323";

/** Canvas text falls back silently, so the fonts must be loaded before drawing. */
export const loadFonts = () =>
  Promise.allSettled([
    document.fonts.load(`600 40px "${FONT}"`),
    document.fonts.load(`700 40px "${FONT}"`),
    document.fonts.load(`40px "${FONT_LCD}"`),
  ]);

type Ctx = CanvasRenderingContext2D;
type Draw = (g: Ctx, w: number, h: number) => void;

export function canvasTexture(w: number, h: number, draw: Draw, color = true) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

function fitFont(g: Ctx, text: string, size: number, maxWidth: number, font: (px: number) => string) {
  g.font = font(size);
  const width = g.measureText(text).width;
  if (width > maxWidth) g.font = font(Math.floor((size * maxWidth) / width));
}

const circle = (g: Ctx, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
};

const patterns: Record<Pattern, (g: Ctx, s: number, fg: string, accent: string, title: string) => void> = {
  halftone(g, s, fg) {
    g.fillStyle = fg;
    const step = s / 34;
    for (let y = 0; y < 34; y++)
      for (let x = 0; x < 34; x++) {
        const px = (x + (y % 2 ? 0.5 : 0)) * step;
        const py = y * step;
        const d = Math.hypot(px - s * 0.62, py - s * 0.58) / (s * 0.5);
        const r = step * 0.62 * Math.max(0, 1 - d);
        if (r < 0.6) continue;
        circle(g, px, py, r);
        g.fill();
      }
  },
  rings(g, s, fg, accent) {
    g.lineWidth = s * 0.0055;
    for (const [x, y, color] of [
      [0.42, 0.62, accent],
      [0.62, 0.54, fg],
    ] as const) {
      g.strokeStyle = color;
      for (let r = 1; r < 24; r++) {
        circle(g, s * x, s * y, r * s * 0.0145);
        g.stroke();
      }
    }
  },
  bars(g, s, fg) {
    g.fillStyle = fg;
    let x = s * 0.07;
    for (let i = 0; x < s * 0.9; i++) {
      const width = s * (0.006 + ((i * 7) % 5) * 0.0075);
      g.fillRect(x, s * 0.3, width, s * 0.56);
      x += width + s * (0.008 + ((i * 3) % 4) * 0.007);
    }
  },
  grid(g, s, fg, accent) {
    g.strokeStyle = fg;
    g.globalAlpha = 0.4;
    g.lineWidth = s * 0.0022;
    for (let i = 0; i <= 12; i++) {
      const p = s * (0.07 + i * 0.0717);
      g.beginPath();
      g.moveTo(p, s * 0.28);
      g.lineTo(p, s * 0.93);
      g.stroke();
    }
    for (let i = 0; i <= 9; i++) {
      const p = s * (0.28 + i * 0.0722);
      g.beginPath();
      g.moveTo(s * 0.07, p);
      g.lineTo(s * 0.93, p);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = accent;
    g.fillRect(s * 0.357, s * 0.424, s * 0.287, s * 0.361);
    g.strokeStyle = fg;
    g.lineWidth = s * 0.012;
    circle(g, s * 0.5, s * 0.605, s * 0.23);
    g.stroke();
  },
  letter(g, s, _fg, accent, title) {
    g.fillStyle = accent;
    g.font = `700 ${s * 1.2}px "${FONT}"`;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.fillText(title[0], s * 0.6, s * 1.06);
    g.textAlign = "left";
  },
  scan(g, s, fg) {
    g.fillStyle = fg;
    for (let i = 0; i < 40; i++) {
      const y = s * (0.28 + i * 0.0165);
      const wave = Math.abs(Math.sin(i * 0.31) * Math.cos(i * 0.13));
      g.fillRect(s * (0.07 + wave * 0.3), y, s * (0.86 - wave * 0.55), s * (0.002 + wave * 0.009));
    }
  },
};

export const coverTexture = (cd: Cd) =>
  canvasTexture(768, 768, (g, s) => {
    const [bg, fg, accent] = cd.colors;
    g.fillStyle = bg;
    g.fillRect(0, 0, s, s);
    patterns[cd.pattern](g, s, fg, accent, cd.title);
    g.fillStyle = fg;
    g.textBaseline = "alphabetic";
    fitFont(g, cd.title.toUpperCase(), 112, s * 0.86, (px) => `700 ${px}px "${FONT}"`);
    g.fillText(cd.title.toUpperCase(), s * 0.065, s * 0.18);
    g.fillRect(s * 0.07, s * 0.222, s * 0.86, s * 0.005);
  });

export const spineTexture = (cd: Cd) =>
  canvasTexture(1024, 82, (g, w, h) => {
    const [bg, fg] = cd.colors;
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.textBaseline = "middle";
    g.letterSpacing = "3px";
    fitFont(g, cd.spine, 60, w - 260, (px) => `700 ${px}px "${FONT}"`);
    g.fillText(cd.spine, 34, h / 2 + 4);
    g.font = `600 34px "${FONT}"`;
    g.textAlign = "right";
    g.fillText(cd.kind === "project" ? "PROJECT" : "AUDIO", w - 30, h / 2 + 3);
  });

export const discTexture = (cd: Cd) =>
  canvasTexture(1024, 1024, (g, w, h) => {
    const [bg, fg] = cd.colors;
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    fitFont(g, cd.title.toUpperCase(), 118, 600, (px) => `700 ${px}px "${FONT}"`);
    g.fillText(cd.title.toUpperCase(), w / 2, 270);
    g.fillRect(w * 0.08, h / 2 - 1.5, w * 0.84, 3);
    g.font = `600 34px "${FONT}"`;
    g.letterSpacing = "4px";
    g.fillText(cd.kind === "project" ? "PROJECT DISC" : "COMPACT DISC", w / 2, 760);
    g.font = `600 26px "${FONT}"`;
    g.fillText("DAVID SALAS", w / 2, 800);
  });

/** Ribbed strip beside the booklet of a jewel case. */
export const ribTexture = () =>
  canvasTexture(64, 512, (g, w, h) => {
    g.fillStyle = "#0c0c0d";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#3a3b3e";
    for (let y = 6; y < h; y += 14) g.fillRect(8, y, w - 16, 5);
  });

export const displayTexture = (left: string, right: string) =>
  canvasTexture(1024, 116, (g, w, h) => {
    g.fillStyle = "#050607";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#c9f3ff";
    g.shadowColor = "#4cc9ff";
    g.shadowBlur = 14;
    g.textBaseline = "middle";
    const rightWidth = () => (right ? 330 : 0);
    fitFont(g, left, 104, w - 70 - rightWidth(), (px) => `${px}px "${FONT_LCD}"`);
    g.fillText(left, 32, h / 2 + 4);
    g.textAlign = "right";
    fitFont(g, right, 78, 300, (px) => `${px}px "${FONT_LCD}"`);
    g.fillText(right, w - 32, h / 2 + 4);
  });

/** Text silk-screened onto the player. Coordinates are in model units from the center. */
export const printTexture = (
  width: number,
  height: number,
  color: string,
  labels: { text: string; x: number; y: number; size: number; spacing?: number }[],
) =>
  canvasTexture(1024, Math.round((1024 * height) / width), (g, w, h) => {
    const scale = w / width;
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const { text, x, y, size, spacing = 0 } of labels) {
      g.letterSpacing = `${spacing * scale}px`;
      g.font = `600 ${size * scale}px "${FONT}"`;
      g.fillText(text, w / 2 + (x + spacing / 2) * scale, h / 2 - y * scale);
    }
  });

/* --------------------------------------------------------------- Surfaces */

/** One layer of soft noise: random cells blown up and blended over the canvas. */
function noise(g: Ctx, w: number, h: number, cellsX: number, cellsY: number, alpha: number) {
  const small = document.createElement("canvas");
  small.width = cellsX;
  small.height = cellsY;
  const s = small.getContext("2d")!;
  const data = s.createImageData(cellsX, cellsY);
  for (let i = 0; i < data.data.length; i += 4) {
    const v = Math.random() * 255;
    data.data.set([v, v, v, 255], i);
  }
  s.putImageData(data, 0, 0);
  g.save();
  g.globalAlpha = alpha;
  g.globalCompositeOperation = "overlay";
  g.imageSmoothingQuality = "high";
  g.drawImage(small, 0, 0, w, h);
  g.restore();
}

/** Side of the square the concrete texture covers: four formwork panels. */
export const CONCRETE_TILE = 12.8;
const PANEL = CONCRETE_TILE / 4;

/** Poured concrete with formwork seams and tie holes. Repeats at the seams. */
export const concreteTexture = () =>
  canvasTexture(2560, 2560, (g, w, h) => {
    g.fillStyle = "#99979a";
    g.fillRect(0, 0, w, h);
    noise(g, w, h, 7, 7, 0.2);
    noise(g, w, h, 23, 13, 0.09);
    noise(g, w, h, 100, 100, 0.05);
    noise(g, w, h, 440, 440, 0.07);
    noise(g, w, h, 1280, 1280, 0.12);
    const unit = w / CONCRETE_TILE;
    const seam = (x: number, y: number, sw: number, sh: number) => {
      g.fillStyle = "rgba(38,32,26,.5)";
      g.fillRect(x, y, sw, sh);
      g.fillStyle = "rgba(255,248,235,.12)";
      g.fillRect(x + (sw < sh ? sw : 0), y + (sw < sh ? 0 : sh), sw, sh);
    };
    for (let i = 0; i < 4; i++) {
      seam(i * PANEL * unit, 0, 4, h);
      seam(0, i * PANEL * unit, w, 4);
    }
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 4; k++)
        for (const dx of [0.45, 2.75])
          for (const dy of [0.95, 2.25]) {
            const [cx, cy, r] = [(i * PANEL + dx) * unit, (k * PANEL + dy) * unit, unit * 0.055];
            const hole = g.createRadialGradient(cx, cy, r * 0.3, cx, cy, r);
            hole.addColorStop(0, "#241f1a");
            hole.addColorStop(0.85, "#4f473f");
            hole.addColorStop(1, "rgba(79,71,63,0)");
            g.fillStyle = hole;
            circle(g, cx, cy, r);
            g.fill();
          }
  });

/** Worn enamel: faint blotches, scuffs and scratches, multiplied over the paint color. */
export const wornPaintTexture = () =>
  canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = "#ebebeb";
    g.fillRect(0, 0, w, h);
    noise(g, w, h, 9, 9, 0.3);
    noise(g, w, h, 60, 60, 0.12);
    for (let i = 0; i < 90; i++) {
      const [x, y, turn] = [Math.random() * w, Math.random() * h, Math.random() * 7];
      const length = 8 + Math.random() ** 3 * 130;
      g.strokeStyle = i % 3 ? "rgba(255,255,255,.35)" : "rgba(60,60,60,.3)";
      g.lineWidth = 0.6 + Math.random() * 1.3;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(turn) * length, y + Math.sin(turn) * length);
      g.stroke();
    }
  });

export const woodTexture = (base: string, planks: number) =>
  canvasTexture(2048, 1024, (g, w, h) => {
    const plank = h / planks;
    for (let p = 0; p < planks; p++) {
      const top = p * plank;
      g.save();
      g.beginPath();
      g.rect(0, top, w, plank);
      g.clip();
      g.fillStyle = base;
      g.fillRect(0, top, w, plank);
      g.fillStyle = `rgba(0,0,0,${Math.random() * 0.18})`;
      g.fillRect(0, top, w, plank);
      const center = top + plank * (0.2 + Math.random() * 0.6);
      for (let i = 0; i < 260; i++) {
        const offset = (Math.random() - 0.5) * plank * 1.4;
        const bend = plank * 0.12 * Math.sign(offset) * Math.exp(-Math.abs(offset) / (plank * 0.3));
        g.strokeStyle = Math.random() < 0.62 ? "rgba(28,14,6,1)" : "rgba(214,160,104,1)";
        g.globalAlpha = 0.04 + Math.random() * 0.13;
        g.lineWidth = 0.5 + Math.random() * 2;
        g.beginPath();
        g.moveTo(0, center + offset);
        g.bezierCurveTo(w * 0.35, center + offset + bend, w * 0.55, center + offset + bend, w, center + offset);
        g.stroke();
      }
      g.globalAlpha = 0.8;
      g.fillStyle = "#0d0805";
      if (planks > 1) g.fillRect(0, top, w, 3);
      g.restore();
    }
    noise(g, w, h, 1024, 60, 0.2);
  });

/** Fine horizontal scratches, used as roughness for brushed metal. */
export const brushedTexture = () =>
  canvasTexture(
    1024,
    1024,
    (g, w, h) => {
      g.fillStyle = "#808080";
      g.fillRect(0, 0, w, h);
      noise(g, w, h, 6, 1024, 0.55);
      noise(g, w, h, 40, 1024, 0.35);
    },
    false,
  );

/* --------------------------------------------------------------- Lockers */

export const plateTexture = (number: number, text: string) =>
  canvasTexture(640, 128, (g, w, h) => {
    g.fillStyle = "#e6e4de";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#17181a";
    g.fillRect(0, 0, 104, h);
    g.textBaseline = "middle";
    g.font = `700 78px "${FONT}"`;
    g.fillStyle = "#e6e4de";
    g.textAlign = "center";
    g.fillText(String(number), 52, h / 2 + 5);
    g.textAlign = "left";
    g.fillStyle = "#17181a";
    fitFont(g, text, 84, w - 150, (px) => `700 ${px}px "${FONT}"`);
    g.fillText(text, 128, h / 2 + 5);
  });

export const codeTexture = () =>
  canvasTexture(512, 320, (g, w, h) => {
    g.fillStyle = "#101316";
    g.fillRect(0, 0, w, h);
    const inks = ["#7fb4d8", "#d7dadd", "#e08a4f", "#8c9399"];
    for (let row = 0; row < 13; row++) {
      let x = 26 + [0, 1, 2, 2, 1, 2, 3, 3, 2, 1, 1, 0, 0][row] * 24;
      for (let word = 0; word < 2 + ((row * 5) % 4); word++) {
        const length = 24 + ((row * 37 + word * 53) % 70);
        g.fillStyle = inks[(row + word * 3) % inks.length];
        g.fillRect(x, 22 + row * 22, length, 9);
        x += length + 12;
      }
    }
  });

export const waveTexture = () =>
  canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = "#0b0f12";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#8fdcff";
    g.lineWidth = 4;
    g.beginPath();
    // A chirp: the pitch climbs from left to right.
    for (let x = 0; x <= w - 32; x++) {
      const t = x / (w - 32);
      const y = h * 0.42 + Math.sin(t * t * 75) * 74 * Math.sin(t * Math.PI);
      if (x) g.lineTo(x + 16, y);
      else g.moveTo(x + 16, y);
    }
    g.stroke();
    g.fillStyle = "#d8480f";
    circle(g, w / 2, h * 0.82, 30);
    g.fill();
  });

export const siteTexture = () =>
  canvasTexture(512, 384, (g, w, h) => {
    g.fillStyle = "#dfe3e6";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#2c3a4a";
    g.fillRect(0, 0, w, 40);
    g.fillStyle = "#1c46c2";
    g.fillRect(24, 64, w - 48, 130);
    g.fillStyle = "#ffffff";
    g.fillRect(48, 92, 210, 20);
    g.fillRect(48, 124, 150, 12);
    g.fillStyle = "#a9b1b8";
    for (let i = 0; i < 3; i++) g.fillRect(24 + i * 158, 216, 146, 96);
    g.fillRect(24, 332, 300, 10);
    g.fillRect(24, 352, 220, 10);
  });

export const bookTexture = (title: string, background: string, ink: string) =>
  canvasTexture(768, 128, (g, w, h) => {
    g.fillStyle = background;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ink;
    g.fillRect(26, 0, 6, h);
    g.fillRect(w - 32, 0, 6, h);
    g.textBaseline = "middle";
    g.letterSpacing = "4px";
    fitFont(g, title, 76, w - 130, (px) => `700 ${px}px "${FONT}"`);
    g.fillText(title, 62, h / 2 + 5);
  });

/** Pair of lit level meters. */
export const dialTexture = () =>
  canvasTexture(640, 160, (g, w, h) => {
    g.fillStyle = "#1a0b03";
    g.fillRect(0, 0, w, h);
    for (const x of [0, w / 2]) {
      const glow = g.createRadialGradient(x + w / 4, h, 10, x + w / 4, h * 0.6, w * 0.26);
      glow.addColorStop(0, "#ffd592");
      glow.addColorStop(1, "#c55a12");
      g.fillStyle = glow;
      g.fillRect(x + 8, 8, w / 2 - 16, h - 16);
      const [cx, cy] = [x + w / 4, h * 1.35];
      g.strokeStyle = "#2a1206";
      for (let i = 0; i <= 14; i++) {
        const a = -0.62 + (i / 14) * 1.24;
        const r = h * (i % 7 ? 1.06 : 1.13);
        g.lineWidth = i % 7 ? 2 : 4;
        g.beginPath();
        g.moveTo(cx + Math.sin(a) * h, cy - Math.cos(a) * h);
        g.lineTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r);
        g.stroke();
      }
      const needle = x ? 0.12 : -0.2;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.sin(needle) * h * 1.08, cy - Math.cos(needle) * h * 1.08);
      g.stroke();
    }
  });
