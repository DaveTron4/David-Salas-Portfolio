import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { kit } from "./kit";
import { useLife } from "./life";
import { photoImage, CHARM } from "./pictures";

/* David's plush keychain, "nice to meet you". Shaped after his photo, which is also its texture. */

/** Pixels of the photo. The charm hangs from (174, 14). */
const [WIDE, HIGH] = [350, 720];
/** Scene units per pixel. */
const K = 0.0016;
const CHAIN = 0.28;

/** An ellipsoid or a stretched limb in photo pixels, flattened toward the viewer. */
function lump(points: [x: number, y: number, r: number][], depth: number, z = 0) {
  const path = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, -y, 0)));
  const radii = points.map(([, , r]) => r);
  const rows = 26;
  const out: number[] = [];
  const index: number[] = [];
  const sides = 28;
  const total = path.getLength();
  const [first, last] = [radii[0], radii[radii.length - 1]];
  for (let i = 0; i <= rows; i++) {
    // Rounded ends reach one radius past the path
    const s = -first + ((1 - Math.cos((i / rows) * Math.PI)) / 2) * (total + first + last);
    const t = THREE.MathUtils.clamp(s / Math.max(total, 0.001), 0, 1);
    const at = t * (radii.length - 1);
    const k = Math.min(Math.floor(at), radii.length - 2);
    let r = THREE.MathUtils.lerp(radii[k], radii[k + 1], THREE.MathUtils.smoothstep(at - k, 0, 1));
    const over = s < 0 ? -s / first : s > total ? (s - total) / last : 0;
    r *= Math.sqrt(Math.max(0, 1 - over * over));
    const along = path.getTangent(t);
    const center = path.getPoint(t).addScaledVector(along, s < 0 ? s : Math.max(0, s - total));
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      out.push(center.x + Math.cos(a) * r * -along.y, center.y + Math.cos(a) * r * along.x, z + Math.sin(a) * r * depth);
      if (i < rows && j < sides) {
        const p = i * (sides + 1) + j;
        index.push(p, p + 1, p + sides + 1, p + 1, p + sides + 2, p + sides + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function build() {
  const plush = mergeGeometries([
    lump([[172, 162, 142], [172, 190, 146]], 0.82),
    lump([[180, 300, 68], [180, 400, 80], [175, 540, 80]], 0.72),
    lump([[86, 372, 24], [70, 430, 29], [66, 484, 25]], 0.85),
    lump([[258, 372, 24], [270, 430, 28], [272, 482, 24]], 0.85),
    lump([[140, 570, 41], [137, 655, 39]], 1.1),
    lump([[212, 570, 41], [208, 660, 37]], 1.1),
  ]);
  // The photo is projected straight on
  const at = plush.getAttribute("position");
  plush.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => [at.getX(i) / WIDE, 1 + at.getY(i) / HIGH]).flat(), 2));

  const tag = new THREE.BufferGeometry();
  const corners = [[222, 684], [250, 699], [286, 629], [253, 616]];
  tag.setAttribute("position", new THREE.Float32BufferAttribute(corners.flatMap(([x, y]) => [x, -y, 48]), 3));
  tag.setAttribute("uv", new THREE.Float32BufferAttribute(corners.flatMap(([x, y]) => [x / WIDE, 1 - y / HIGH]), 2));
  tag.setIndex([0, 1, 2, 0, 2, 3]);
  tag.computeVertexNormals();

  const loop = new THREE.TorusGeometry(13, 4, 8, 24).scale(0.7, 1.5, 1).translate(174, -8, 0);
  for (const g of [plush, tag, loop]) g.translate(-174, 0, 0).scale(K, K, K);
  const beads = mergeGeometries(
    Array.from({ length: 24 }, (_, i) => new THREE.SphereGeometry(0.0135, 8, 6).translate(i % 2 ? 0.012 : -0.012, -(i / 23) * CHAIN, 0)),
  );
  return { plush, tag, loop, beads };
}

export default function Plush({ position }: { position: [number, number, number] }) {
  const parts = useMemo(build, []);
  const texture = useMemo(() => {
    const t = new THREE.Texture(photoImage(CHARM));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }, []);
  useEffect(
    () => () => {
      Object.values(parts).forEach((g) => g.dispose());
      texture.dispose();
    },
    [parts, texture],
  );
  const swing = useRef<THREE.Group>(null!);
  useLife((t) => {
    swing.current.rotation.z = Math.sin(t * 1.5) * 0.035;
  });
  return (
    <group position={position}>
      <group ref={swing}>
        <mesh geometry={parts.beads} material={kit.nickel} castShadow />
        <group position-y={-CHAIN - 0.02}>
          <mesh geometry={parts.plush} castShadow receiveShadow>
            <meshPhysicalMaterial map={texture} bumpMap={texture} bumpScale={1.2} roughness={1} sheen={0.6} sheenRoughness={0.7} sheenColor="#fff4dd" />
          </mesh>
          <mesh geometry={parts.loop} castShadow>
            <meshStandardMaterial color="#ece6d8" roughness={0.9} />
          </mesh>
          <mesh geometry={parts.tag} castShadow>
            <meshStandardMaterial map={texture} roughness={0.7} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
