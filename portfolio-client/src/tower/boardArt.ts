import { canvasTexture, noise } from "./art";
import { cds } from "./cds";
import { disc, poly } from "./likes";
import { BOARD_PHOTOS, photoImage, POSTCARDS } from "./pictures";
import { seeded } from "./random";
import { drawCover } from "./stickers";

/* Things pinned to the corkboard. Everything on it is a fact from David's resume or a taste he shared. */

type Ctx = CanvasRenderingContext2D;
const TYPE = '"Barlow Condensed"';
const HAND = '"Covered By Your Grace"';
/** Pixels per scene unit. */
const SCALE = 260;

const write = (g: Ctx, text: string, x: number, y: number, size: number, color: string, font = HAND, align: CanvasTextAlign = "center") => {
  g.font = `${font === HAND ? "" : "700 "}${size}px ${font}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillText(text, x, y);
};
const paper = (g: Ctx, w: number, h: number, color: string) => {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
};
const grain = (g: Ctx, w: number, h: number) => {
  noise(g, w, h, 9, 9, 0.14);
  noise(g, w, h, w / 3, h / 3, 0.12);
};

export interface Pinned {
  id: string;
  at: [number, number];
  size: [number, number];
  turn: number;
  /** Where the pin goes, from the middle. Defaults to the top edge. */
  pin?: [number, number];
  pinColor: string;
  draw: (g: Ctx, w: number, h: number) => void;
}

/** Everything on the board. Call it once the pictures are loaded. */
export const pinned = (): Pinned[] => [
  {
    // Instant photo; the portrait itself is a separate picture on top
    id: "portrait",
    at: [-3.2, 1.05],
    size: [1.9, 2.26],
    turn: 0.045,
    pinColor: "#c4261d",
    draw: (g, w, h) => {
      paper(g, w, h, "#f3efe4");
      grain(g, w, h);
      write(g, "David", w / 2, h * 0.955, h * 0.135, "#26211d");
    },
  },
  {
    id: "degree",
    at: [1.45, 1.72],
    size: [2.5, 1.16],
    turn: -0.03,
    pinColor: "#e8b21e",
    draw: (g, w, h) => {
      // Felt pennant
      poly(g, "#1d4fa3", [[0, 0], [w, h / 2], [0, h]]);
      poly(g, "#f1ead9", [[0, 0], [w * 0.06, h * 0.03], [w * 0.06, h * 0.97], [0, h]]);
      // Each line shrinks until its far end is inside the point of the pennant
      const line = (text: string, middle: number, size: number, color: string) => {
        const left = w * 0.1;
        for (let s = size; ; s -= 1) {
          g.font = `700 ${s}px ${TYPE}`;
          const right = left + g.measureText(text).width;
          const room = (h / 2) * (1 - right / w) - Math.abs(middle - h / 2) - s * 0.42;
          if (room < h * 0.035 && s > 8) continue;
          write(g, text, left, middle + s * 0.36, s, color, TYPE, "left");
          return;
        }
      };
      line("COMPUTER SCIENCE", h * 0.27, h * 0.13, "#f2c14b");
      line("GEORGIA STATE", h * 0.5, h * 0.36, "#f6f1e4");
      line("CLASS OF 2026", h * 0.73, h * 0.13, "#f2c14b");
      g.globalCompositeOperation = "source-atop";
      noise(g, w, h, w / 2, h / 2, 0.3);
    },
    pin: [-1.14, 0.36],
  },
  {
    id: "ribbon",
    at: [3.55, 1.2],
    size: [1.1, 1.72],
    turn: 0.04,
    pinColor: "#e8b21e",
    pin: [0, 0.76],
    draw: (g, w, h) => {
      const [x, y, r] = [w / 2, w / 2, w / 2];
      for (const side of [-1, 1])
        poly(g, side < 0 ? "#b3241b" : "#c92d21", [[x + side * r * 0.08, y], [x + side * r * 0.62, y], [x + side * r * 0.74, h], [x + side * r * 0.44, h * 0.93], [x + side * r * 0.14, h]]);
      // Gathered satin
      for (let i = 0; i < 36; i++) {
        const [a, b] = [(i / 36) * Math.PI * 2, ((i + 1.15) / 36) * Math.PI * 2];
        poly(g, i % 2 ? "#d93a2a" : "#a81f17", [[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(b) * r, y + Math.sin(b) * r]]);
      }
      disc(g, x, y, r * 0.71, "#f2c14b");
      disc(g, x, y, r * 0.66, "#f8f2e2");
      write(g, "1ST", x, y - r * 0.02, r * 0.52, "#a81f17", TYPE);
      write(g, "BEST FEATURE", x, y + r * 0.22, r * 0.2, "#26211d", TYPE);
      write(g, "HACKLANTA 2026", x, y + r * 0.41, r * 0.165, "#26211d", TYPE);
    },
  },
  {
    id: "mixtape",
    at: [-1.15, -1.2],
    size: [1.34, 1.72],
    turn: -0.055,
    pinColor: "#1f8a70",
    draw: (g, w, h) => {
      paper(g, w, h, "#efe5c9");
      g.fillStyle = "#d9502f";
      g.fillRect(0, 0, w, h * 0.21);
      g.fillStyle = "#e9a13b";
      g.fillRect(0, h * 0.21, w, h * 0.022);
      write(g, "ON REPEAT", w / 2, h * 0.182, h * 0.105, "#f8f2e2", TYPE);
      cds
        .filter(({ kind }) => kind === "music")
        .forEach(({ title }, i) => {
          const y = h * (0.325 + i * 0.086);
          g.fillStyle = "rgba(60,80,120,.35)";
          g.fillRect(w * 0.07, y + h * 0.012, w * 0.86, 1.5);
          write(g, title, w * 0.1, y, h * 0.088, "#23305c", HAND, "left");
        });
      grain(g, w, h);
    },
  },
  {
    id: "spanish",
    at: [-3.68, -1.0],
    size: [0.88, 0.88],
    turn: 0.09,
    pinColor: "#20262c",
    draw: (g, w, h) => {
      paper(g, w, h, "#f4c93f");
      const curl = g.createLinearGradient(0, h * 0.7, 0, h);
      curl.addColorStop(0, "rgba(120,80,0,0)");
      curl.addColorStop(1, "rgba(120,80,0,.28)");
      g.fillStyle = curl;
      g.fillRect(0, 0, w, h);
      write(g, "también", w / 2, h * 0.42, h * 0.27, "#26211d");
      write(g, "hablo", w / 2, h * 0.65, h * 0.27, "#26211d");
      write(g, "español", w / 2, h * 0.88, h * 0.27, "#26211d");
    },
  },
  {
    id: "badge",
    at: [0.62, -1.95],
    size: [1.2, 0.84],
    turn: -0.05,
    pinColor: "#d8d5cc",
    draw: (g, w, h) => {
      paper(g, w, h, "#f5f1e7");
      g.fillStyle = "#17466b";
      g.fillRect(0, 0, w, h * 0.42);
      write(g, "SHPE AT GEORGIA STATE", w / 2, h * 0.355, h * 0.15, "#f5f1e7", TYPE);
      write(g, "David Salas", w / 2, h * 0.71, h * 0.28, "#26211d");
      write(g, "SOFTWARE DEVELOPMENT LEAD", w / 2, h * 0.89, h * 0.112, "#17466b", TYPE);
      grain(g, w, h);
    },
  },
  {
    // David's photo of Atlanta, or a drawn skyline until there is one
    id: "atlanta",
    at: [-0.98, 1.3],
    size: [2.3, 1.72],
    turn: 0.025,
    pinColor: "#ee7b30",
    draw: (g, w, h) => {
      const image = photoImage(BOARD_PHOTOS[0]);
      if (image) drawCover(g, image, 0, 0, w, h);
      else {
        // Postcard: skyline at dusk
        const sky = g.createLinearGradient(0, 0, 0, h);
        ["#2b2d6e", "#b2508f", "#f2895a", "#f9cf7f"].forEach((c, i) => sky.addColorStop(i / 3, c));
        g.fillStyle = sky;
        g.fillRect(0, 0, w, h);
        disc(g, w * 0.68, h * 0.55, w * 0.15, "#fff0c4");
        const towers = [[0.02, 0.62, 0.13], [0.14, 0.5, 0.12], [0.27, 0.58, 0.1], [0.38, 0.38, 0.13], [0.52, 0.56, 0.11], [0.64, 0.46, 0.11], [0.76, 0.6, 0.12], [0.88, 0.53, 0.12]];
        for (const [x, y, tw] of towers) {
          g.fillStyle = "#1c1838";
          g.fillRect(x * w, y * h, tw * w, h);
          poly(g, "#1c1838", [[x * w, y * h], [(x + tw / 2) * w, (y - tw * 0.55) * h], [(x + tw) * w, y * h]]);
          g.fillStyle = "#ffd98a";
          for (let k = 0; k < 14; k++) if ((k * 5 + Math.round(x * 50)) % 3) g.fillRect((x + tw * (0.2 + (k % 3) * 0.26)) * w, (y + 0.03 + Math.floor(k / 3) * 0.05) * h, w * 0.016, h * 0.018);
        }
      }
      g.strokeStyle = "#f5efe0";
      g.lineWidth = w * 0.07;
      g.strokeRect(0, 0, w, h);
      write(g, "ATLANTA", w * 0.07, h * 0.9, h * 0.15, "#fdf3dc", TYPE, "left");
      grain(g, w, h);
    },
  },
  {
    // This month, with today circled
    id: "calendar",
    at: [0.72, -0.42],
    size: [1.6, 1.95],
    turn: 0.02,
    pinColor: "#c4261d",
    draw: (g, w, h) => {
      const now = new Date();
      paper(g, w, h, "#f6f0e2");
      const sky = g.createLinearGradient(0, 0, 0, h * 0.42);
      ["#2a7f86", "#e8b04b", "#dd5a33"].forEach((c, i) => sky.addColorStop(i / 2, c));
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h * 0.42);
      disc(g, w * 0.7, h * 0.22, w * 0.11, "#fbe9c0");
      ["#a8402f", "#6d2c39", "#33203a"].forEach((c, i) => {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(0, h * 0.42);
        for (let x = 0; x <= w; x += 6) g.lineTo(x, h * (0.29 + i * 0.045) + Math.sin(x / (w * (0.13 - i * 0.02)) + i * 2) * h * 0.022);
        g.lineTo(w, h * 0.42);
        g.fill();
      });
      write(g, now.toLocaleString("en-US", { month: "long", year: "numeric" }).toUpperCase(), w / 2, h * 0.52, h * 0.082, "#26211d", TYPE);
      const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
      const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      for (let d = 1; d <= days; d++) {
        const cell = first + d - 1;
        const [x, y] = [w * (0.12 + (cell % 7) * 0.127), h * (0.61 + Math.floor(cell / 7) * 0.073)];
        write(g, String(d), x, y, h * 0.052, cell % 7 === 0 ? "#c4261d" : "#26211d", TYPE);
        if (d !== now.getDate()) continue;
        g.strokeStyle = "#c4261d";
        g.lineWidth = w * 0.012;
        g.beginPath();
        g.ellipse(x, y - h * 0.018, w * 0.06, h * 0.036, 0.2, 0, 7);
        g.stroke();
      }
      grain(g, w, h);
    },
  },
  ...[
    { at: [-2.5, -1.55] as [number, number], size: [1.12, 1.4] as [number, number], turn: -0.06, tones: ["#8ecae6", "#fef3c7", "#2f6b4f"], pinColor: "#1f8a70" },
    { at: [2.35, 0.1] as [number, number], size: [1.12, 1.4] as [number, number], turn: 0.05, tones: ["#f7b267", "#f25f5c", "#3d2645"], pinColor: "#d8d5cc" },
  ].map(({ tones, ...item }, i): Pinned => ({
    // More of David's photos; landscapes until then
    ...item,
    id: `photo-${i + 1}`,
    draw: (g, w, h) => {
      paper(g, w, h, "#f4f1e8");
      const [x, y, pw, ph] = [w * 0.07, h * 0.055, w * 0.86, h * 0.76];
      const image = photoImage(BOARD_PHOTOS[i + 1]);
      if (image) return drawCover(g, image, x, y, pw, ph);
      const sky = g.createLinearGradient(0, y, 0, y + ph);
      sky.addColorStop(0, tones[0]);
      sky.addColorStop(1, tones[1]);
      g.fillStyle = sky;
      g.fillRect(x, y, pw, ph);
      g.fillStyle = tones[2];
      g.beginPath();
      g.moveTo(x, y + ph);
      for (let k = 0; k <= 30; k++) g.lineTo(x + (k / 30) * pw, y + ph * (0.72 - Math.abs(Math.sin(k * 0.21 + i * 1.3)) * 0.24));
      g.lineTo(x + pw, y + ph);
      g.fill();
    },
  })),
  ...[
    { at: [-3.62, -1.92] as [number, number], w: 1.12, turn: 0.05, pinColor: "#2a7f86" },
    { at: [3.5, -0.22] as [number, number], w: 1.02, turn: -0.07, pinColor: "#e8b21e" },
  ].flatMap(({ w, ...item }, i): Pinned[] => {
    // Postcards of paintings, in their own proportions
    const image = photoImage(POSTCARDS[i]);
    if (!image) return [];
    return [
      {
        ...item,
        id: `postcard-${i}`,
        size: [w, (w * image.naturalHeight) / image.naturalWidth],
        draw: (g, pw, ph) => {
          drawCover(g, image, 0, 0, pw, ph);
          grain(g, pw, ph);
        },
      },
    ];
  }),
];

export const pinnedTexture = ({ size: [w, h], draw }: Pinned) => canvasTexture(Math.round(w * SCALE), Math.round(h * SCALE), draw);

/** Pressed cork granules. */
export const corkTexture = () =>
  canvasTexture(2048, 1192, (g, w, h) => {
    const random = seeded(12);
    paper(g, w, h, "#a98a63");
    const tones = ["#b8996f", "#8d6d48", "#b08f64", "#c7a97e", "#6f5235", "#9c7c55"];
    for (let i = 0; i < 42000; i++) {
      g.fillStyle = tones[Math.floor(random(0, tones.length))];
      g.globalAlpha = random(0.2, 0.65);
      g.beginPath();
      g.ellipse(random(0, w), random(0, h), random(1.5, 5), random(1, 3.6), random(0, 3), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    noise(g, w, h, 12, 8, 0.2);
  });
