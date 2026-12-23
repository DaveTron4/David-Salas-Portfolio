import * as THREE from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CODE_SHARE, FILES_SHARE, reach } from "./progress";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { brushedTexture, loadAlbums, loadFonts, marbleTexture, potTexture, ribTexture, sheenTexture, wornPaintTexture } from "./art";
import { loadBooks } from "./library";
import { cds } from "./cds";
import { FLOOR_D, ROOM_W, WALL_H } from "./layout";
import { loadIcons, loadModels } from "./models";
import { loadPictures } from "./pictures";

/** Shared materials. Filled once by loadKit(), before the scene mounts. */
export interface Kit {
  environment: THREE.DataTexture;
  casing: THREE.Material;
  casingDark: THREE.Material;
  tray: THREE.Material;
  button: THREE.Material;
  buttonHover: THREE.Material;
  interior: THREE.Material;
  blackPlastic: THREE.Material;
  blackSteel: THREE.Material;
  brushed: THREE.Material;
  faceplate: THREE.Material;
  chrome: THREE.Material;
  mirror: THREE.Material;
  ribs: THREE.Material;
  glass: THREE.Material;
  caseGlass: THREE.Material;
  /** Clear sheet behind the neon name. */
  acrylic: THREE.Material;
  /** Edges of a jewel case, and light on its lid. */
  caseEdge: THREE.Material;
  sheen: THREE.Material;
  glassEdge: THREE.Material;
  playerWood: THREE.Material;
  shelfWood: THREE.Material;
  slatWood: THREE.Material;
  concrete: THREE.Material;
  stem: THREE.Material;
  silver: THREE.Material;
  nickel: THREE.Material;
  cone: THREE.Material;
  brass: THREE.Material;
  bronze: THREE.Material;
  marble: THREE.Material;
  vinyl: THREE.Material;
  /** Shared by materials made next to the things they cover. */
  leatherNormal: THREE.Texture;
  /** Photo of David for the corkboard. */
  portrait: THREE.Texture;
  clayNormal: THREE.Texture;
  clayMap: THREE.Texture;
  glazeMap: THREE.Texture;
  /** Smooth metal on small parts. */
  polished: THREE.Material;
  /** Brushed nickel with a soft shine. */
  satin: THREE.Material;
  /** Leaf cut out of a scan, for vines. */
  leaf: THREE.Texture;
  /** Foggy woods on the monitor. */
  wallpaper: THREE.Texture;
  lockerRed: THREE.Material;
  lockerBlue: THREE.Material;
  lockerInside: THREE.Material;
  floor: THREE.Material;
}

export const ENVIRONMENT_ROTATION = new THREE.Euler(0, 1.2, 0);

export const kit = {} as Kit;
let loading: Promise<void> | undefined;

export const loadKit = () => (loading ??= build());

/** Scene units one repeat of the scans covers on the wall and floor, whose sizes are in layout.ts. */
const WALL_TILE = 12.8;
const FLOOR_TILE = 14;

/** Turns the daylight in the reflections into lamplight. */
function warm({ image: { data } }: THREE.DataTexture) {
  const { fromHalfFloat, toHalfFloat } = THREE.DataUtils;
  const pixels = data as unknown as Uint16Array;
  for (let i = 0; i < pixels.length; i += 4) {
    const light = (fromHalfFloat(pixels[i]) + fromHalfFloat(pixels[i + 1]) + fromHalfFloat(pixels[i + 2])) / 3;
    pixels[i] = toHalfFloat(light);
    pixels[i + 1] = toHalfFloat(light * 0.68);
    pixels[i + 2] = toHalfFloat(light * 0.4);
  }
}

async function build() {
  const files = THREE.DefaultLoadingManager;
  files.onProgress = (_, done, all) => reach(CODE_SHARE + (FILES_SHARE * done) / all);
  const textures = new THREE.TextureLoader();
  const load = (name: string) => textures.loadAsync(`/tower/${name}.webp`);
  const fonts = loadFonts();
  const [environment, [grainNormal, woodNormal, leather, clay], [wall, wallNormal], [walnut, walnutNormal, walnutRough], [parquet, parquetNormal, parquetRough], rosewood, portrait, leaf, wallpaper] =
    await Promise.all([
      new EXRLoader().loadAsync("/tower/warehouse.exr"),
      Promise.all(["grain-normal", "wood-normal", "leather-normal", "clay-normal"].map(load)),
      Promise.all(["wall-color", "wall-normal"].map(load)),
      Promise.all(["walnut-color", "walnut-normal", "walnut-rough"].map(load)),
      Promise.all(["parquet-color", "parquet-normal", "parquet-rough"].map(load)),
      load("rosewood-color"),
      load("portrait"),
      load("leaf"),
      load("foggy-trees"),
      fonts,
      loadModels(),
      loadIcons(),
      loadPictures(),
      loadBooks(fonts),
      loadAlbums(cds),
    ]);
  files.onProgress = undefined!;
  for (const photo of [wall, walnut, parquet, rosewood, portrait, leaf, wallpaper]) photo.colorSpace = THREE.SRGBColorSpace;
  environment.mapping = THREE.EquirectangularReflectionMapping;
  warm(environment);

  const tile = <T extends THREE.Texture>(texture: T, x: number, y: number, rotation = 0) => {
    const copy = texture.clone();
    copy.wrapS = copy.wrapT = THREE.RepeatWrapping;
    copy.repeat.set(x, y);
    copy.rotation = rotation;
    copy.anisotropy = 16;
    copy.needsUpdate = true;
    return copy;
  };
  const grain = tile(grainNormal, 2.4, 2.4);
  const scratches = tile(brushedTexture(), 0.7, 0.7);
  const paint = tile(wornPaintTexture(), 0.22, 0.22);
  const leatherNormal = tile(leather, 2, 2);
  const plastic = (color: string, options: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.52,
      metalness: 0.25,
      normalMap: grain,
      normalScale: new THREE.Vector2(0.35, 0.35),
      ...options,
    });
  // Only reflections are added on top of what is behind, which reads as clear plastic or glass.
  const glass = new THREE.MeshStandardMaterial({
    color: "#000000",
    roughness: 0.08,
    envMapIntensity: 0.55,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Cases lie flat and catch the skylights at a low angle, so they reflect much less.
  const caseGlass = glass.clone();
  caseGlass.envMapIntensity = 0.1;

  // Lights leave no spots on it
  const acrylic = new THREE.MeshBasicMaterial({ color: "#1a1211", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });

  Object.assign(kit, {
    environment,
    casing: plastic("#70767c"),
    casingDark: plastic("#4b5055"),
    tray: plastic("#3a3f44", { roughness: 0.45 }),
    button: plastic("#7d8389", { roughness: 0.42 }),
    buttonHover: plastic("#aab0b6", { roughness: 0.42 }),
    interior: new THREE.MeshStandardMaterial({ color: "#0d0e0f", roughness: 0.95 }),
    blackPlastic: plastic("#101113", { roughness: 0.4, metalness: 0 }),
    blackSteel: plastic("#2b2d30", { roughness: 0.42, metalness: 0.6, envMapIntensity: 1.6 }),
    brushed: new THREE.MeshPhysicalMaterial({
      color: "#d6d8da",
      envMapIntensity: 1.5,
      metalness: 1,
      roughness: 0.62,
      roughnessMap: scratches,
      anisotropy: 0.7,
    }),
    faceplate: new THREE.MeshPhysicalMaterial({
      color: "#e2e4e6",
      metalness: 0.65,
      envMapIntensity: 1.2,
      roughness: 0.8,
      roughnessMap: scratches,
    }),
    chrome: new THREE.MeshStandardMaterial({ color: "#dcdee0", metalness: 1, roughness: 0.2, envMapIntensity: 1.6 }),
    mirror: new THREE.MeshPhysicalMaterial({
      color: "#e4e6e8",
      metalness: 1,
      roughness: 0.14,
      iridescence: 1,
      iridescenceIOR: 1.7,
      iridescenceThicknessMinimum: 200,
      iridescenceThicknessMaximum: 600,
      side: THREE.DoubleSide,
    }),
    ribs: new THREE.MeshStandardMaterial({ map: ribTexture(), roughness: 0.4 }),
    glass,
    caseGlass,
    acrylic,
    caseEdge: new THREE.MeshStandardMaterial({ color: "#e8eef0", roughness: 0.12, envMapIntensity: 2.4, transparent: true, opacity: 0.42 }),
    sheen: new THREE.MeshBasicMaterial({ map: sheenTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }),
    glassEdge: new THREE.MeshStandardMaterial({ color: "#8fc4bb", roughness: 0.15, transparent: true, opacity: 0.7 }),
    // Grain runs up the player's sides and along the shelf.
    playerWood: new THREE.MeshPhysicalMaterial({
      map: tile(rosewood, 0.3, 0.3),
      normalMap: tile(woodNormal, 0.6, 1.2, Math.PI / 2),
      normalScale: new THREE.Vector2(0.15, 0.15),
      roughness: 0.5,
      clearcoat: 0.35,
      clearcoatRoughness: 0.3,
    }),
    shelfWood: new THREE.MeshStandardMaterial({
      color: new THREE.Color(1.6, 1.55, 1.5),
      map: tile(walnut, 0.14, 0.14),
      normalMap: tile(walnutNormal, 0.14, 0.14),
      normalScale: new THREE.Vector2(2, 2),
      roughnessMap: tile(walnutRough, 0.14, 0.14),
      roughness: 0.7,
    }),
    // Lighter strips for the front of the computer
    slatWood: new THREE.MeshStandardMaterial({ color: new THREE.Color(3.4, 3.5, 3.3), map: tile(walnut, 0.3, 0.14), normalMap: tile(walnutNormal, 0.3, 0.14), roughness: 0.55 }),
    concrete: new THREE.MeshStandardMaterial({
      // The scan is four formwork panels wide. The tint takes out its green cast.
      color: new THREE.Color(0.98, 1.1, 1.6),
      map: tile(wall, ROOM_W / WALL_TILE, WALL_H / WALL_TILE),
      normalMap: tile(wallNormal, ROOM_W / WALL_TILE, WALL_H / WALL_TILE),
      normalScale: new THREE.Vector2(2.5, 2.5),
      roughness: 0.9,
    }),
    polished: new THREE.MeshStandardMaterial({ color: "#e4e6e8", metalness: 1, roughness: 0.3, envMapIntensity: 2 }),
    satin: new THREE.MeshStandardMaterial({ color: "#928f89", metalness: 0.92, roughness: 0.36, envMapIntensity: 2.4 }),
    leaf,
    wallpaper,
    lockerRed: plastic("#b3201c", { map: paint, roughness: 0.38, metalness: 0.1 }),
    lockerBlue: plastic("#2c66a3", { map: paint, roughness: 0.4, metalness: 0.15 }),
    lockerInside: plastic("#5b5f61", { roughness: 0.6, metalness: 0.2 }),
    floor: new THREE.MeshStandardMaterial({
      color: "#e2c4a6",
      map: tile(parquet, ROOM_W / FLOOR_TILE, FLOOR_D / FLOOR_TILE),
      normalMap: tile(parquetNormal, ROOM_W / FLOOR_TILE, FLOOR_D / FLOOR_TILE),
      normalScale: new THREE.Vector2(1.2, 1.2),
      // The scan is of polished wood; this one is waxed
      roughnessMap: tile(parquetRough, ROOM_W / FLOOR_TILE, FLOOR_D / FLOOR_TILE),
      roughness: 4.2,
    }),
    stem: new THREE.MeshStandardMaterial({ color: "#5d7a3c", roughness: 0.7 }),
    silver: new THREE.MeshStandardMaterial({ color: "#d9d6d0", metalness: 1, roughness: 0.24, envMapIntensity: 1.3 }),
    nickel: new THREE.MeshStandardMaterial({ color: "#c9c0b4", metalness: 1, roughness: 0.2, envMapIntensity: 1.5 }),
    cone: new THREE.MeshStandardMaterial({ color: "#1d1c1c", roughness: 0.75, normalMap: tile(leather, 3, 1), side: THREE.DoubleSide }),
    brass: new THREE.MeshStandardMaterial({ color: "#c79a4e", metalness: 1, roughness: 0.3, roughnessMap: scratches, envMapIntensity: 1.2 }),
    bronze: plastic("#4a3524", { metalness: 0.8, roughness: 0.45, normalMap: tile(clay, 2, 2), envMapIntensity: 1.4 }),
    marble: new THREE.MeshPhysicalMaterial({ map: marbleTexture(), roughness: 0.25, clearcoat: 0.5 }),
    vinyl: plastic("#151413", { roughness: 0.5, metalness: 0, normalMap: tile(leather, 1.6, 1.6), normalScale: new THREE.Vector2(0.6, 0.6) }),
    leatherNormal,
    portrait,
    clayNormal: tile(clay, 3, 2),
    clayMap: tile(potTexture(false), 1, 1),
    glazeMap: tile(potTexture(true), 1, 1),
  } satisfies Kit);

  // envMapIntensity only counts on materials that hold the map themselves.
  for (const material of Object.values(kit)) {
    if (material instanceof THREE.MeshStandardMaterial && material.envMapIntensity !== 1) {
      // The room is dim, so reflections are too
      material.envMapIntensity *= 0.42;
      material.envMap = environment;
      material.envMapRotation.copy(ENVIRONMENT_ROTATION);
    }
  }
}

/** Maps textures in model units, so grain keeps one scale on every part. */
function projectUVs(geometry: THREE.BufferGeometry) {
  const { position, normal } = geometry.attributes;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs);
    const [u, v] = nx > ny && nx > nz ? [z, y] : ny > nz ? [x, z] : [x, y];
    uv.set([u, v], i * 2);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/** Fine edges get a single facet, since their roundness is too small to see. */
export const boxGeometry = (w: number, h: number, d: number, bevel: number) =>
  projectUVs(new RoundedBoxGeometry(w, h, d, bevel > 0.026 ? 3 : 1, Math.min(bevel, w / 2.1, h / 2.1, d / 2.1)));

/** Upright column whose front swells out and falls away toward the outer edge. */
export function columnGeometry(left: number, right: number, back: number, front: number, height: number) {
  const shape = new THREE.Shape();
  shape.moveTo(left, -back);
  shape.lineTo(right, -back);
  shape.lineTo(right, -(front - 0.1));
  shape.bezierCurveTo(right, -(front + 0.02), right - 0.1, -(front + 0.055), right - 0.22, -(front + 0.055));
  shape.quadraticCurveTo(left + 0.06, -(front + 0.05), left, -front);
  const bevel = 0.008;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height - bevel * 2,
    curveSegments: 20,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
  });
  geometry.translate(0, 0, bevel);
  geometry.rotateX(-Math.PI / 2);
  return projectUVs(toCreasedNormals(geometry, 0.5));
}
