/* Original sticker art inspired by David's favorite games, anime and music. No logos or characters. */

type Ctx = CanvasRenderingContext2D;
/** Draws inside a box of w x h pixels. */
export type Draw = (g: Ctx, w: number, h: number) => void;
export interface Item {
  /** Size in scene units. */
  w: number;
  h: number;
  draw: Draw;
  /** Paper held up by a magnet, rather than a sticker. */
  paper?: boolean;
}

const FONT = '"Barlow Condensed"';

export const disc = (g: Ctx, x: number, y: number, r: number, fill?: string) => {
  if (fill) g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
export const poly = (g: Ctx, fill: string, points: number[][]) => {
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
/** Works in a box 100 wide, whatever the real size. */
const unit =
  (draw: (g: Ctx) => void): Draw =>
  (g, w) => {
    g.save();
    g.scale(w / 100, w / 100);
    draw(g);
    g.restore();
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
const lettering = (g: Ctx, text: string, x: number, y: number, size: number, color: string) => {
  g.font = `700 ${size}px ${FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(text, x, y);
};
const star = (g: Ctx, x: number, y: number, r: number, color: string) =>
  poly(g, color, Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    return [x + Math.cos(a) * r * (i % 2 ? 0.4 : 1), y + Math.sin(a) * r * (i % 2 ? 0.4 : 1)];
  }));

/** Pale horned mask in a box 100 wide and 131 tall. */
export const drawMask = (g: Ctx) => {
  g.fillStyle = "#f1eee6";
  g.beginPath();
  g.moveTo(50, 118);
  g.bezierCurveTo(22, 116, 16, 92, 20, 68);
  g.bezierCurveTo(4, 50, 8, 22, 26, 12);
  g.bezierCurveTo(20, 30, 28, 44, 40, 49);
  g.quadraticCurveTo(50, 46, 60, 49);
  g.bezierCurveTo(72, 44, 80, 30, 74, 12);
  g.bezierCurveTo(92, 22, 96, 50, 80, 68);
  g.bezierCurveTo(84, 92, 78, 116, 50, 118);
  g.fill();
  g.fillStyle = "#0d0f16";
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(50 + s * 17, 84, 10, 15, s * 0.2, 0, 7);
    g.fill();
  }
  g.strokeStyle = "#0d0f16";
  g.lineWidth = 2;
  g.beginPath();
  [[62, 49], [58, 57], [63, 62], [59, 70]].forEach(([x, y]) => g.lineTo(x, y));
  g.stroke();
};

export const LIKES: Item[] = [
  // League of Legends: blue crystal in a gold setting
  { w: 0.85, h: 0.95, draw: unit((g) => {
    poly(g, "#8a6a2c", [[50, 0], [98, 28], [98, 84], [50, 112], [2, 84], [2, 28]]);
    poly(g, "#e2c26a", [[50, 5], [93, 31], [93, 81], [50, 107], [7, 81], [7, 31]]);
    poly(g, "#0a1b2c", [[50, 13], [86, 35], [86, 77], [50, 99], [14, 77], [14, 35]]);
    poly(g, "#1aa6d8", [[50, 20], [70, 46], [50, 92], [30, 46]]);
    poly(g, "#7fe6ff", [[50, 20], [50, 50], [30, 46]]);
    poly(g, "#d4f9ff", [[50, 20], [60, 44], [50, 50]]);
    poly(g, "#0d6c9e", [[70, 46], [50, 50], [50, 92]]);
    for (const x of [22, 78]) poly(g, "#33bfe8", [[x, 48], [x + 5, 58], [x, 70], [x - 5, 58]]);
  }) },
  // Hollow Knight: pale horned mask
  { w: 0.72, h: 0.95, draw: unit((g) => {
    g.fillStyle = "#1b2130";
    g.beginPath();
    g.roundRect(0, 0, 100, 132, 18);
    g.fill();
    drawMask(g);
  }) },
  // Minecraft: grass block
  { w: 0.85, h: 0.95, draw: unit((g) => {
    const cell = (a: number[], b: number[], o: number[], colors: string[], salt: number) => {
      for (let i = 0; i < 8; i++)
        for (let k = 0; k < 8; k++) {
          const at = (u: number, v: number) => [o[0] + a[0] * u + b[0] * v, o[1] + a[1] * u + b[1] * v];
          const color = salt && k < (((i * 5) % 3) ? 2 : 3) ? ["#5f9b3c", "#548a35"][(i + k) % 2] : colors[(i * 7 + k * 5 + i * k * 3) % colors.length];
          poly(g, color, [at(i, k), at(i + 1.06, k), at(i + 1.06, k + 1.06), at(i, k + 1.06)]);
        }
    };
    cell([6, 3.4], [-6, 3.4], [50, 1], ["#76b64a", "#6aa843", "#83c455", "#61993d"], 0);
    cell([6, 3.4], [0, 6.6], [2, 28.2], ["#7d5a3c", "#6d4c31", "#8b6646", "#5f4029"], 1);
    cell([6, -3.4], [0, 6.6], [50, 55.4], ["#66482f", "#583c26", "#714f35", "#4b321f"], 2);
  }) },
  // Minecraft: pickaxe
  { w: 0.85, h: 0.85, draw: pixels([
    "    00000    ", "   0122110   ", "    00012100 ", "       041210", "      0434010", "     0434 010", "    0434  010", "   0434   010", "  0434    010", " 0434      0 ", "0434         ", "034          ", "00           ",
  ], ["#17313a", "#2fc4bd", "#a5f5ec", "#8a5a2c", "#5d3a1a"]) },
  // God of War Ragnarök: frost axe
  { w: 0.85, h: 1.15, draw: unit((g) => {
    g.save();
    g.translate(52, 68);
    g.rotate(0.5);
    round(g, "#5b3820", -5, -52, 10, 118, 4);
    for (let i = 0; i < 7; i++) round(g, "#c9a05a", -6, -4 + i * 9, 12, 3, 1);
    g.fillStyle = "#8fa3b0";
    g.beginPath();
    g.moveTo(-4, -50);
    g.quadraticCurveTo(-30, -58, -44, -46);
    g.quadraticCurveTo(-40, -18, -34, 4);
    g.quadraticCurveTo(-24, -14, -4, -18);
    g.fill();
    g.fillStyle = "#dff4ff";
    g.beginPath();
    g.moveTo(-44, -46);
    g.quadraticCurveTo(-40, -18, -34, 4);
    g.quadraticCurveTo(-33, -20, -36, -47);
    g.fill();
    poly(g, "#8fa3b0", [[5, -46], [18, -40], [18, -26], [5, -22]]);
    g.strokeStyle = "#4fd0ff";
    g.lineWidth = 2.6;
    for (const [x, y] of [[-27, -44], [-19, -42], [-23, -27]]) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 2, y + 11);
      g.moveTo(x + 1, y + 3);
      g.lineTo(x + 6, y + 7);
      g.stroke();
    }
    g.restore();
  }) },
  // One Piece: straw hat
  { w: 1.1, h: 0.62, draw: unit((g) => {
    g.fillStyle = "#e9bd4f";
    g.beginPath();
    g.ellipse(50, 40, 49, 14, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(22, 38);
    g.bezierCurveTo(22, -8, 78, -8, 78, 38);
    g.fill();
    g.fillStyle = "#c4231b";
    g.beginPath();
    g.moveTo(21.8, 38);
    g.lineTo(23, 24);
    g.quadraticCurveTo(50, 33, 77, 24);
    g.lineTo(78.2, 38);
    g.quadraticCurveTo(50, 48, 21.8, 38);
    g.fill();
    g.strokeStyle = "#a67824";
    g.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.ellipse(50, 40, 46 - i * 5, 12 - i * 1.6, 0, 0.25, Math.PI - 0.25);
      g.stroke();
    }
    for (const x of [34, 42, 50, 58, 66]) {
      g.beginPath();
      g.moveTo(50 + (x - 50) * 0.5, 5);
      g.quadraticCurveTo(x, 14, 50 + (x - 50) * 1.35, 24);
      g.stroke();
    }
  }) },
  // Berserk: slab of a sword over a red slash
  { w: 0.6, h: 1.45, draw: unit((g) => {
    poly(g, "#b3161a", [[0, 172], [30, 120], [16, 122], [58, 60], [44, 62], [100, 4], [74, 70], [88, 68], [46, 138], [60, 136]]);
    g.save();
    g.translate(50, 118);
    g.rotate(0.12);
    poly(g, "#34373c", [[-19, 50], [-19, -96], [6, -116], [19, -98], [19, 50]]);
    poly(g, "#6c7178", [[-19, 50], [-19, -96], [6, -116], [-9, -92], [-9, 50]]);
    g.fillStyle = "#1d1f22";
    for (const y of [-60, -20, 20]) g.fillRect(-4, y, 15, 1.8);
    round(g, "#24262a", -25, 48, 50, 9, 2);
    round(g, "#6b4a2d", -5, 57, 10, 50, 3);
    g.fillStyle = "#d8c7a4";
    for (let i = 0; i < 5; i++) g.fillRect(-5, 62 + i * 9, 10, 3);
    disc(g, 0, 110, 7, "#24262a");
    g.restore();
  }) },
  // Evangelion: purple and green emergency label
  { w: 1.25, h: 0.7, draw: unit((g) => {
    round(g, "#4a2a80", 0, 0, 100, 56, 3);
    for (let i = -1; i < 9; i++) poly(g, i % 2 ? "#17121f" : "#7be33c", [[i * 13, 56], [i * 13 + 13, 56], [i * 13 + 21, 46], [i * 13 + 8, 46]].map(([x, y]) => [Math.min(100, Math.max(0, x)), y]));
    lettering(g, "EMERGENCY", 50, 17, 23, "#ff8a1e");
    for (let i = 0; i < 6; i++) {
      const x = 12 + i * 15.2;
      poly(g, i === 2 ? "#ff8a1e" : "#7be33c", Array.from({ length: 6 }, (_, k) => [x + Math.cos((k * Math.PI) / 3) * 7, 36 + Math.sin((k * Math.PI) / 3) * 7]));
      poly(g, "#2b174f", Array.from({ length: 6 }, (_, k) => [x + Math.cos((k * Math.PI) / 3) * 4.6, 36 + Math.sin((k * Math.PI) / 3) * 4.6]));
    }
  }) },
  // Gintama: wooden sword and strawberry milk
  { w: 0.95, h: 1.05, draw: unit((g) => {
    g.save();
    g.translate(50, 55);
    g.rotate(0.75);
    round(g, "#8a5427", -5, -60, 10, 124, 5);
    round(g, "#b57a3e", -5, -60, 4, 124, 3);
    round(g, "#5b3416", -9, 24, 18, 5, 2);
    g.restore();
    poly(g, "#f7c3cf", [[28, 34], [50, 12], [72, 34]]);
    round(g, "#e58ea2", 28, 8, 44, 8, 2);
    round(g, "#fdf3f0", 28, 34, 44, 66, 3);
    g.fillStyle = "#f29db0";
    g.fillRect(28, 78, 44, 22);
    g.fillStyle = "#d92f45";
    g.beginPath();
    g.moveTo(50, 74);
    g.bezierCurveTo(34, 62, 34, 44, 50, 48);
    g.bezierCurveTo(66, 44, 66, 62, 50, 74);
    g.fill();
    poly(g, "#4e9a3f", [[40, 47], [50, 40], [60, 47], [50, 52]]);
    lettering(g, "MILK", 50, 89.5, 17, "#ffffff");
  }) },
  // GTO: chalkboard
  { w: 1.15, h: 0.8, draw: unit((g) => {
    round(g, "#9a6a35", 0, 0, 100, 68, 3);
    round(g, "#1f4a3a", 5, 5, 90, 53, 1);
    lettering(g, "LESSON 1", 50, 23, 21, "#f3f1e4");
    lettering(g, "LIVE A LITTLE", 50, 43, 14.5, "#f6d25c");
    g.strokeStyle = "#f3f1e4";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(17, 33);
    for (let x = 17; x < 84; x += 6) g.lineTo(x + 3, 33 + (x % 4 ? 1.2 : -1));
    g.stroke();
    round(g, "#f8f6ee", 66, 59, 13, 3.4, 1.5);
    round(g, "#e8707a", 53, 59, 9, 3.4, 1.5);
  }) },
  // Dragon Ball: four-star orb
  { w: 0.85, h: 0.85, draw: unit((g) => {
    const glow = g.createRadialGradient(36, 30, 4, 50, 50, 52);
    ["#ffe9a0", "#ffb52e", "#f08410", "#c65706"].forEach((c, i) => glow.addColorStop(i / 3, c));
    g.fillStyle = glow;
    disc(g, 50, 50, 50);
    for (const [x, y] of [[36, 40], [63, 37], [38, 66], [65, 63]]) star(g, x, y, 11, "#c71f12");
    g.fillStyle = "rgba(255,255,255,.75)";
    g.beginPath();
    g.ellipse(30, 19, 12, 6, -0.6, 0, 7);
    g.fill();
  }) },
  // Dragon Ball: golden cloud
  { w: 1.1, h: 0.62, draw: unit((g) => {
    const puffs = [[20, 34, 17], [38, 21, 19], [60, 20, 18], [80, 32, 17], [50, 36, 19], [34, 40, 14], [68, 40, 14]];
    puffs.forEach(([x, y, r]) => disc(g, x, y, r, "#f2b51d"));
    puffs.forEach(([x, y, r]) => disc(g, x - 1.5, y - 2.5, r * 0.84, "#ffd84d"));
    g.strokeStyle = "#d98f0c";
    g.lineWidth = 2.6;
    g.lineCap = "round";
    for (const [x, y, r] of [[38, 24, 8], [62, 25, 7], [22, 36, 6], [79, 36, 6]]) {
      g.beginPath();
      g.arc(x, y, r, -2.6, 1.6);
      g.arc(x - r * 0.2, y, r * 0.45, 1.6, 4);
      g.stroke();
    }
  }) },
  // JoJo's Bizarre Adventure: the rumbling sound drawn around tense moments
  { w: 1.15, h: 0.86, draw: unit((g) => {
    // One "go": a hook of three strokes with two marks beside it
    const go = (x: number, y: number, s: number, turn: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.scale(s, s);
      for (const [color, grow] of [["#2a0f3d", 3.4], ["#c936c4", 0]] as const) {
        g.lineJoin = "miter";
        g.strokeStyle = color;
        g.lineWidth = grow * 2;
        for (const shape of [
          [[-15, -13], [12, -16], [10, 17], [3, 16], [4, -7], [-14, -4]],
          [[-17, 9], [11, 7], [10, 17], [-16, 19]],
          [[14, -24], [18, -25], [20, -15], [16, -14]],
          [[21, -26], [25, -27], [27, -17], [23, -16]],
        ]) {
          poly(g, color, shape);
          if (!grow) continue;
          g.closePath();
          g.stroke();
        }
      }
      g.restore();
    };
    go(22, 50, 0.95, -0.14);
    go(51, 39, 0.82, 0.02);
    go(76, 27, 0.66, 0.12);
  }) },
  // Music: CD
  { w: 0.8, h: 0.8, draw: (g, w) => {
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
  // Music: cassette
  { w: 1, h: 0.66, draw: (g, w, h) => {
    round(g, "#f0ece0", 0, 0, w, h, w * 0.05);
    round(g, "#e2512a", w * 0.06, h * 0.08, w * 0.88, h * 0.56, w * 0.03);
    g.fillStyle = "#f4b93a";
    g.fillRect(w * 0.06, h * 0.2, w * 0.88, h * 0.09);
    round(g, "#20242a", w * 0.2, h * 0.32, w * 0.6, h * 0.24, h * 0.12);
    disc(g, w * 0.32, h * 0.44, h * 0.09, "#f0ece0");
    disc(g, w * 0.68, h * 0.44, h * 0.09);
    poly(g, "#20242a", [[w * 0.24, h], [w * 0.3, h * 0.76], [w * 0.7, h * 0.76], [w * 0.76, h]]);
  } },
];
