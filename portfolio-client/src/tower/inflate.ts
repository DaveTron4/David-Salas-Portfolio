import * as THREE from "three";

/** Rows of points across the picture. */
const ROWS = 96;
/** Opacity from which a pixel is part of the object. The rest keeps its color, so edges don't bleed. */
const SOLID = 148;

/**
 * Turns a cutout picture into a stuffed toy: its outline puffed up front and back, thickest where it
 * is widest. The picture is projected straight on. The toy stands on y = 0, `height` tall.
 */
export function inflate(image: HTMLImageElement, height: number, depth = 1) {
  const cols = Math.round((ROWS * image.naturalWidth) / image.naturalHeight);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [cols, ROWS];
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(image, 0, 0, cols, ROWS);
  const { data } = g.getImageData(0, 0, cols, ROWS);
  const alpha = (x: number, y: number) => (x < 0 || y < 0 || x >= cols || y >= ROWS ? 0 : data[(y * cols + x) * 4 + 3]);
  const inside = (x: number, y: number) => alpha(x, y) > SOLID;

  // A membrane blown up over the outline; its square root is round in every cross section
  const puff = new Float32Array(cols * ROWS);
  for (let pass = 0; pass < 260; pass++)
    for (let y = 1; y < ROWS - 1; y++)
      for (let x = 1; x < cols - 1; x++) {
        const i = y * cols + x;
        if (!inside(x, y)) continue;
        const settled = (puff[i - 1] + puff[i + 1] + puff[i - cols] + puff[i + cols] + 2) / 4;
        puff[i] += (settled - puff[i]) * 1.85;
      }

  const scale = height / ROWS;
  const position: number[] = [];
  const uv: number[] = [];
  const add = (x: number, y: number, z: number) => {
    position.push((x + 0.5 - cols / 2) * scale, (ROWS - y - 0.5) * scale, z * scale);
    uv.push((x + 0.5) / cols, 1 - (y + 0.5) / ROWS);
    return position.length / 3 - 1;
  };
  const front = new Int32Array(cols * ROWS).fill(-1);
  const back = new Int32Array(cols * ROWS).fill(-1);
  const near = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy] as const)).filter(([dx, dy]) => dx || dy);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (inside(x, y)) {
        const z = Math.sqrt(puff[i]) * depth;
        front[i] = add(x, y, z);
        back[i] = add(x, y, -z);
        continue;
      }
      // Points just outside move onto the outline, where front and back meet
      let [sx, sy, n] = [0, 0, 0];
      for (const [dx, dy] of near) {
        if (!inside(x + dx, y + dy)) continue;
        const t = (SOLID - alpha(x, y)) / (alpha(x + dx, y + dy) - alpha(x, y));
        sx += x + dx * t;
        sy += y + dy * t;
        n++;
      }
      if (n) front[i] = back[i] = add(sx / n, sy / n, 0);
    }
  const index: number[] = [];
  for (let y = 0; y < ROWS - 1; y++)
    for (let x = 0; x < cols - 1; x++) {
      const corners = [y * cols + x, y * cols + x + 1, (y + 1) * cols + x, (y + 1) * cols + x + 1];
      if (corners.some((c) => front[c] < 0) || corners.every((c) => front[c] === back[c])) continue;
      const [a, b, c, d] = corners.map((k) => front[k]);
      index.push(a, c, b, b, c, d);
      const [e, f, m, o] = corners.map((k) => back[k]);
      index.push(e, f, m, f, o, m);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
