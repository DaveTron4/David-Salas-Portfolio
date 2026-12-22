import { canvasTexture, noise } from "./art";

type Ctx = CanvasRenderingContext2D;
const disc = (g: Ctx, x: number, y: number, r: number, fill: string) => {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
const fade = (g: Ctx, h: number, stops: string[]) => {
  const gradient = g.createLinearGradient(0, 0, 0, h);
  stops.forEach((color, i) => gradient.addColorStop(i / (stops.length - 1), color));
  return gradient;
};

/** Original prints for the walls. Each fills a 3:4 sheet. */
const PRINTS = {
  /** Sun over layered hills */
  hills(g: Ctx, w: number, h: number) {
    g.fillStyle = fade(g, h, ["#f6c667", "#f08a4b", "#d9483b"]);
    g.fillRect(0, 0, w, h);
    disc(g, w * 0.62, h * 0.33, w * 0.24, "#fbe9c0");
    ["#c2403d", "#8f2f45", "#5b2748", "#2f1c3d"].forEach((color, i) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 6)
        g.lineTo(x, h * (0.52 + i * 0.12) + Math.sin(x / (w * (0.16 + i * 0.03)) + i * 2.1) * h * 0.045 + Math.sin(x / (w * 0.07) + i) * h * 0.01);
      g.lineTo(w, h);
      g.fill();
    });
  },
  /** One big poppy */
  poppy(g: Ctx, w: number, h: number) {
    g.fillStyle = "#12656b";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#8fbf6b";
    g.lineWidth = w * 0.022;
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.42);
    g.bezierCurveTo(w * 0.56, h * 0.65, w * 0.42, h * 0.8, w * 0.5, h);
    g.stroke();
    g.fillStyle = "#8fbf6b";
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(w * 0.49, h * 0.86);
      g.quadraticCurveTo(w * (0.5 + side * 0.36), h * 0.82, w * (0.5 + side * 0.4), h * 0.64);
      g.quadraticCurveTo(w * (0.5 + side * 0.12), h * 0.7, w * 0.49, h * 0.86);
      g.fill();
    }
    [["#c9281c", 0.05], ["#e2402a", 0.8], ["#ef5b36", 1.55], ["#d93322", 2.35], ["#ee6a42", 3.15]].forEach(([color, turn]) => {
      g.save();
      g.translate(w * 0.5, h * 0.36);
      g.rotate(Number(turn) * 1.6);
      g.fillStyle = String(color);
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-w * 0.42, -h * 0.06, -w * 0.3, -h * 0.32, 0, -h * 0.27);
      g.bezierCurveTo(w * 0.3, -h * 0.32, w * 0.42, -h * 0.06, 0, 0);
      g.fill();
      g.restore();
    });
    disc(g, w * 0.5, h * 0.36, w * 0.095, "#1d1420");
    for (let i = 0; i < 18; i++) disc(g, w * 0.5 + Math.cos(i * 0.349) * w * 0.135, h * 0.36 + Math.sin(i * 0.349) * w * 0.135, w * 0.013, "#f4d35e");
  },
  /** Night street with power lines */
  night(g: Ctx, w: number, h: number) {
    g.fillStyle = fade(g, h, ["#1d1b52", "#5a3a9c", "#e86fa5", "#ffc27a"]);
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) disc(g, ((i * 97) % 100) * 0.01 * w, ((i * 53) % 50) * 0.01 * h, w * (0.0015 + (i % 3) * 0.0012), "#fff4dc");
    disc(g, w * 0.3, h * 0.24, w * 0.13, "#fff1c9");
    const towers = [0.05, 0.19, 0.31, 0.47, 0.6, 0.76, 0.88];
    towers.forEach((x, i) => {
      const top = h * (0.62 + ((i * 5) % 4) * 0.06);
      g.fillStyle = i % 2 ? "#251c52" : "#191340";
      g.fillRect(w * (x - 0.06), top, w * 0.17, h);
      for (let k = 0; k < 24; k++) {
        if ((k * 7 + i * 3) % 5 > 1) continue;
        g.fillStyle = "#ffd98a";
        g.fillRect(w * (x - 0.045 + (k % 4) * 0.036), top + h * (0.02 + Math.floor(k / 4) * 0.045), w * 0.018, h * 0.02);
      }
    });
    g.strokeStyle = "#120d2c";
    g.lineWidth = w * 0.02;
    g.beginPath();
    g.moveTo(w * 0.8, h);
    g.lineTo(w * 0.8, h * 0.3);
    g.moveTo(w * 0.66, h * 0.36);
    g.lineTo(w * 0.94, h * 0.36);
    g.stroke();
    g.lineWidth = w * 0.006;
    for (const [x, sag] of [[0.68, 0.52], [0.8, 0.46], [0.92, 0.42]]) {
      g.beginPath();
      g.moveTo(w * x, h * 0.36);
      g.quadraticCurveTo(w * 0.35, h * sag, 0, h * 0.34);
      g.stroke();
    }
  },
  /** Seventies arches */
  arches(g: Ctx, w: number, h: number) {
    g.fillStyle = "#f2e3c6";
    g.fillRect(0, 0, w, h);
    const colors = ["#264653", "#2a9d8f", "#e9c46a", "#f4a261", "#d9502f"];
    const band = w * 0.075;
    colors.forEach((color, i) => {
      const r = w * 0.42 - i * band;
      g.strokeStyle = color;
      g.lineWidth = band * 0.96;
      g.beginPath();
      g.moveTo(w * 0.5 - r, h);
      g.lineTo(w * 0.5 - r, h * 0.44);
      g.arc(w * 0.5, h * 0.44, r, Math.PI, 0);
      g.lineTo(w * 0.5 + r, h);
      g.stroke();
    });
    disc(g, w * 0.5, h * 0.47, w * 0.055, "#d9502f");
  },
  /** Paper cut-out leaves */
  leaves(g: Ctx, w: number, h: number) {
    const tiles = ["#f4b6a6", "#f7d486", "#a9cfc4", "#ec7f5a", "#5a7fb8", "#f3e8d2"];
    const cut = ["#1f5f54", "#c33d2b", "#24406e", "#fbeedb", "#f6c94f", "#2b7a62"];
    for (let i = 0; i < 6; i++) {
      const [cx, cy] = [w * (i % 2 ? 0.75 : 0.25), h * (1 / 6 + Math.floor(i / 2) / 3)];
      g.fillStyle = tiles[i];
      g.fillRect(cx - w * 0.25, cy - h / 6, w * 0.5, h / 3);
      g.save();
      g.translate(cx, cy);
      g.rotate((i - 2.5) * 0.28);
      g.fillStyle = cut[i];
      for (let k = -3; k <= 3; k++)
        for (const side of [-1, 1]) {
          g.beginPath();
          g.ellipse(side * w * 0.075, k * h * 0.036, w * (0.105 - Math.abs(k) * 0.014), h * 0.0155, side * -0.55, 0, 7);
          g.fill();
        }
      g.fillRect(-w * 0.011, -h * 0.13, w * 0.022, h * 0.27);
      g.restore();
    }
  },
};

export type Print = keyof typeof PRINTS;

export const posterTexture = (print: Print) =>
  canvasTexture(576, 768, (g, w, h) => {
    PRINTS[print](g, w, h);
    // Paper margin
    g.strokeStyle = "#f1eada";
    g.lineWidth = w * 0.07;
    g.strokeRect(0, 0, w, h);
    noise(g, w, h, 12, 16, 0.12);
    noise(g, w, h, 288, 384, 0.13);
  });
