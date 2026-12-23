/* The letters of the neon name. The 3D sign and the loading screen both draw them, so this file stays free of three.js. */

export type Point = [number, number];
/** One bent tube, from corner to corner with a rounding radius at each. */
export type Stroke = { at: Point[]; round?: number } | { arc: [cx: number, cy: number, rx: number, ry: number, from: number, to: number] } | { curve: Point[] };

/** Letters as single lines, in a box one unit high. */
export const GLYPHS: Record<string, { w: number; strokes: Stroke[] }> = {
  D: { w: 0.62, strokes: [{ curve: [[0, 0.5], [0, 0.93], [0.05, 1], [0.24, 1], [0.5, 0.88], [0.62, 0.5], [0.5, 0.12], [0.24, 0], [0.05, 0], [0, 0.07], [0, 0.5]] }] },
  A: { w: 0.66, strokes: [{ at: [[0, 0], [0.33, 1], [0.66, 0]], round: 0.09 }, { at: [[0.14, 0.32], [0.52, 0.32]] }] },
  V: { w: 0.66, strokes: [{ at: [[0, 1], [0.33, 0], [0.66, 1]], round: 0.09 }] },
  I: { w: 0, strokes: [{ at: [[0, 0], [0, 1]] }] },
  S: { w: 0.54, strokes: [{ curve: [[0.53, 0.83], [0.43, 0.96], [0.27, 1], [0.08, 0.93], [0.02, 0.75], [0.1, 0.59], [0.27, 0.51], [0.45, 0.42], [0.53, 0.25], [0.46, 0.07], [0.27, 0], [0.1, 0.04], [0, 0.18]] }] },
  L: { w: 0.48, strokes: [{ at: [[0, 1], [0, 0], [0.48, 0]], round: 0.1 }] },
  C: { w: 0.62, strokes: [{ arc: [0.34, 0.5, 0.34, 0.5, 0.95, Math.PI * 2 - 0.95] }] },
  R: { w: 0.56, strokes: [{ curve: [[0, 0], [0, 0.45], [0, 0.93], [0.05, 1], [0.3, 1], [0.5, 0.92], [0.55, 0.74], [0.48, 0.55], [0.28, 0.47], [0.06, 0.47]] }, { at: [[0.28, 0.46], [0.56, 0]] }] },
};
const GAP = 0.27;
const SPACE = 0.5;
/** Radius of the glass, in scene units. */
export const TUBE = 0.052;

export interface Sign {
  /** Height of a letter in scene units. Everything else here is in letter heights, from the middle of the sign. */
  cap: number;
  letters: { char: string; x: number; y: number }[];
  width: number;
  height: number;
}

function layOut(lines: string[], cap: number, leading: number): Sign {
  const letters: Sign["letters"] = [];
  let widest = 0;
  lines.forEach((line, row) => {
    const width = [...line].reduce((sum, c) => sum + (c === " " ? SPACE : GLYPHS[c].w + GAP), -GAP);
    widest = Math.max(widest, width);
    const y = ((lines.length - 1) / 2 - row) * leading - 0.5;
    let x = -width / 2;
    for (const char of line) {
      if (char !== " ") letters.push({ char, x, y });
      x += char === " " ? SPACE : GLYPHS[char].w + GAP;
    }
  });
  return { cap, letters, width: widest, height: (lines.length - 1) * leading + 1 };
}

export const SIGNS = {
  wide: layOut(["DAVID SALAS CARRASCAL"], 0.78, 0),
  stacked: layOut(["DAVID", "SALAS", "CARRASCAL"], 0.57, 1.5),
};
