import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SPINES, spineAtlas } from "./art";
import { kit } from "./kit";
import { bookGeometry, bookMaterial, type Placed } from "./library";
import { seeded } from "./random";

const materials: Partial<Record<"books" | "records", THREE.Material>> = {};
const getMaterial = (kind: "books" | "records") =>
  (materials[kind] ??= new THREE.MeshStandardMaterial({
    map: spineAtlas(kind),
    normalMap: kit.leatherNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: kind === "books" ? 0.78 : 0.5,
  }));

/** Upright box whose front shows one spine from the atlas, and whose top shows pages. */
function spineBox(w: number, h: number, d: number, cell: number) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const uv = geometry.attributes.uv;
  const cells = SPINES + 1;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4);
    const [u, v] = [uv.getX(i), uv.getY(i)];
    if (face === 4) uv.setXY(i, (cell + 0.03 + u * 0.94) / cells, 0.05 + v * 0.94);
    else if (face === 2) uv.setXY(i, (SPINES + 0.1 + u * 0.8) / cells, 0.1 + v * 0.8);
    // Covers use the plain strip at the bottom of the spine
    else uv.setXY(i, (cell + 0.2 + u * 0.6) / cells, 0.01 + v * 0.025);
  }
  return geometry;
}

/** Row of books or records standing side by side, spines to the front. */
export default function Row({
  kind = "books",
  from,
  to,
  y,
  z,
  height,
  depth,
  thickness,
  seed,
}: {
  kind?: "books" | "records";
  from: number;
  to: number;
  y: number;
  z: number;
  height: number;
  depth: number;
  thickness: number;
  seed: number;
}) {
  const geometry = useMemo(() => {
    const random = seeded(seed);
    const parts: THREE.BufferGeometry[] = [];
    let last = -1;
    for (let x = from; x < to; ) {
      const w = thickness * random(0.7, 1.35);
      const h = height * (kind === "books" ? random(0.82, 1) : random(0.98, 1));
      let cell = Math.floor(random(0, SPINES));
      if (cell === last) cell = (cell + 1) % SPINES;
      last = cell;
      parts.push(
        spineBox(w * 0.95, h, depth * random(0.92, 1), cell)
          .rotateZ(random(-0.012, 0.022))
          .translate(x + w / 2, y + h / 2, z + random(-0.05, 0.03)),
      );
      x += w;
    }
    return mergeGeometries(parts);
  }, [kind, from, to, y, z, height, depth, thickness, seed]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={getMaterial(kind)} castShadow receiveShadow />;
}

/** Real books from library.ts, as one mesh. */
export function Library({ books }: { books: Placed[] }) {
  const key = JSON.stringify(books);
  const geometry = useMemo(() => bookGeometry(JSON.parse(key) as Placed[]), [key]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={bookMaterial} castShadow receiveShadow />;
}
