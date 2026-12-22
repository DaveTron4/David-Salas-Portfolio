import * as THREE from "three";
import type { Cd, Pattern } from "./cds";

export const FONT_DISPLAY = "Caprasimo";
export const FONT_BODY = "DM Sans Variable";
export const FONT_LCD = "VT323";

/** Canvas text falls back silently, so the fonts must be loaded before drawing. */
export const loadFonts = () =>
  Promise.allSettled([
    document.fonts.load(`40px "${FONT_DISPLAY}"`),
    document.fonts.load(`800 40px "${FONT_BODY}"`),
    document.fonts.load(`40px "${FONT_LCD}"`),
  ]);

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

export function canvasTexture(w: number, h: number, draw: Draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function fitFont(
  g: CanvasRenderingContext2D,
  text: string,
  size: number,
  maxWidth: number,
  font: (px: number) => string,
) {
  g.font = font(size);
  const width = g.measureText(text).width;
  if (width > maxWidth) g.font = font(Math.floor((size * maxWidth) / width));
}

const circle = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};

const patterns: Record<Pattern, (g: CanvasRenderingContext2D, w: number, h: number, a: string, b: string) => void> = {
  sun(g, w, h, a, b) {
    g.fillStyle = b;
    circle(g, w * 0.5, h * 0.72, h * 0.5);
    g.fillStyle = a;
    circle(g, w * 0.5, h * 0.72, h * 0.34);
    g.fillStyle = b;
    circle(g, w * 0.5, h * 0.72, h * 0.18);
  },
  burst(g, w, h, a, b) {
    g.save();
    g.translate(w * 0.56, h * 0.42);
    for (let i = 0; i < 16; i++) {
      const length = i % 2 ? h * 0.24 : h * 0.4;
      g.fillStyle = i % 2 ? a : b;
      g.beginPath();
      g.moveTo(-h * 0.022, 0);
      g.lineTo(0, -length);
      g.lineTo(h * 0.022, 0);
      g.fill();
      g.rotate(Math.PI / 8);
    }
    g.fillStyle = a;
    circle(g, 0, 0, h * 0.06);
    g.restore();
  },
  boomerang(g, w, h, a, b) {
    const shape = (x: number, y: number, s: number, turn: number, color: string) => {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.scale(s, s);
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(-100, 50);
      g.quadraticCurveTo(-20, -110, 0, -60);
      g.quadraticCurveTo(20, -110, 100, 50);
      g.quadraticCurveTo(110, 90, 70, 70);
      g.quadraticCurveTo(0, 0, -70, 70);
      g.quadraticCurveTo(-110, 90, -100, 50);
      g.fill();
      g.restore();
    };
    shape(w * 0.62, h * 0.32, h / 300, 0.5, b);
    shape(w * 0.3, h * 0.5, h / 430, -0.7, a);
    g.fillStyle = b;
    circle(g, w * 0.18, h * 0.18, h * 0.04);
  },
  stripes(g, w, h, a, b) {
    for (let i = 0; i < 7; i++) {
      g.fillStyle = i % 2 ? a : b;
      g.beginPath();
      g.roundRect(w * (0.12 + i * 0.112), h * (0.08 + (i % 3) * 0.06), w * 0.075, h * (0.34 + ((i * 2) % 5) * 0.06), w * 0.04);
      g.fill();
    }
  },
  checker(g, w, _h, a, b) {
    const size = w / 8;
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 8; x++) {
        if ((x + y) % 2) continue;
        g.fillStyle = b;
        g.fillRect(x * size, y * size, size, size);
      }
    g.fillStyle = a;
    circle(g, w * 0.5, size * 2, size * 1.35);
  },
  orbs(g, w, h, a, b) {
    g.strokeStyle = a;
    g.lineWidth = h * 0.012;
    [0.24, 0.5, 0.76].forEach((x, i) => {
      g.beginPath();
      g.moveTo(w * x, 0);
      g.lineTo(w * x, h * (0.24 + (i % 2) * 0.16));
      g.stroke();
      g.fillStyle = i % 2 ? a : b;
      circle(g, w * x, h * (0.3 + (i % 2) * 0.16), h * 0.12);
    });
  },
};

export const coverTexture = (cd: Cd) =>
  canvasTexture(720, 634, (g, w, h) => {
    const [bg, fg, accent] = cd.colors;
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    patterns[cd.pattern](g, w, h, fg, accent);
    g.fillStyle = bg;
    g.fillRect(0, h * 0.76, w, h * 0.24);
    g.fillStyle = fg;
    g.textBaseline = "alphabetic";
    fitFont(g, cd.title, 84, w - 80, (px) => `${px}px "${FONT_DISPLAY}"`);
    g.fillText(cd.title, 40, h * 0.92);
  });

export const spineTexture = (cd: Cd) =>
  canvasTexture(1024, 82, (g, w, h) => {
    const [bg, fg, accent] = cd.colors;
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, 0, 26, h);
    g.fillStyle = fg;
    g.textBaseline = "middle";
    fitFont(g, cd.spine, 58, w - 200, (px) => `800 ${px}px "${FONT_BODY}"`);
    g.fillText(cd.spine, 58, h / 2 + 4);
    if (cd.kind === "project") {
      g.font = `800 44px "${FONT_BODY}"`;
      g.textAlign = "right";
      g.fillText("</>", w - 36, h / 2 + 2);
    } else {
      circle(g, w - 66, h / 2, 24);
      g.fillStyle = bg;
      circle(g, w - 66, h / 2, 8);
    }
  });

export const discTexture = (cd: Cd) =>
  canvasTexture(720, 720, (g, w, h) => {
    const [bg, fg, accent] = cd.colors;
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = accent;
    g.lineWidth = 26;
    g.beginPath();
    g.arc(w / 2, h / 2, 306, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = accent;
    g.beginPath();
    g.moveTo(w / 2, h / 2);
    g.arc(w / 2, h / 2, 292, Math.PI * 0.08, Math.PI * 0.92);
    g.fill();
    g.fillStyle = fg;
    g.textAlign = "center";
    fitFont(g, cd.title, 74, 430, (px) => `${px}px "${FONT_DISPLAY}"`);
    g.fillText(cd.title, w / 2, 236);
    g.font = `800 28px "${FONT_BODY}"`;
    g.fillText(cd.kind === "project" ? "PROJECT DISC" : "COMPACT DISC", w / 2, 540);
  });

export const lcdTexture = (line1: string, line2: string, lit: boolean) =>
  canvasTexture(1024, 256, (g, w, h) => {
    const glow = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.6);
    glow.addColorStop(0, lit ? "#2f8dff" : "#1b4d92");
    glow.addColorStop(1, lit ? "#0c3fb0" : "#0c2a5c");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.fillStyle = lit ? "#e6f7ff" : "#9cc3e8";
    fitFont(g, line1, 132, w - 80, (px) => `${px}px "${FONT_LCD}"`);
    g.fillText(line1, 40, 118);
    fitFont(g, line2, 88, w - 80, (px) => `${px}px "${FONT_LCD}"`);
    g.fillText(line2, 40, 212);
  });

export const walnutTexture = () => {
  const texture = canvasTexture(1024, 512, (g, w, h) => {
    g.fillStyle = "#7d4727";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = Math.random() * h;
      const dark = Math.random() < 0.5;
      g.strokeStyle = `rgba(${dark ? "50,22,8" : "178,110,64"},${0.08 + Math.random() * 0.18})`;
      g.lineWidth = 0.6 + Math.random() * 3;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + 16, w * 0.6, y - 16, w, y + 6);
      g.stroke();
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
};
