import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { time } from "./life";

/* Scanned plants and objects from Poly Haven, made lighter for the web. */

export type PlantModel =
  | "alocasia" | "haworthia" | "moneytree" | "moneysmall" | "birdleaf" | "anthurium" | "calathea" | "calatheasmall" | "fern";
export type PropModel = "boombox" | "taperecorder" | "clock" | "bottlevase" | "jar";

export interface Piece {
  name: string;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
}

export const models = {} as Record<PlantModel | PropModel, Piece[]>;

/** Copies a compressed mesh into plain numbers, in scene units, with its placement applied. */
function bake(mesh: THREE.Mesh, scale: number) {
  const geometry = new THREE.BufferGeometry();
  const matrix = mesh.matrixWorld.clone().premultiply(new THREE.Matrix4().makeScale(scale, scale, scale));
  for (const name of ["position", "normal", "uv"]) {
    const from = mesh.geometry.getAttribute(name);
    if (!from) continue;
    const to = new Float32Array(from.count * from.itemSize);
    for (let i = 0; i < from.count; i++) for (let k = 0; k < from.itemSize; k++) to[i * from.itemSize + k] = from.getComponent(i, k);
    geometry.setAttribute(name, new THREE.BufferAttribute(to, from.itemSize));
  }
  geometry.setIndex(mesh.geometry.index);
  return geometry.applyMatrix4(matrix);
}

/** Leaves drift in a light draft; the higher they are above their pot, the more. */
export function sway(material: THREE.Material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 rooted = (modelMatrix * vec4(position, 1.0)).xyz;
        float loose = min(length(position) * 0.012, 0.055);
        transformed.x += sin(uTime * 1.1 + rooted.x * 0.9 + rooted.y * 0.7) * loose;
        transformed.z += cos(uTime * 0.8 + rooted.z * 1.1 + rooted.y * 0.6) * loose;`,
      );
  };
  material.customProgramCacheKey = () => "sway";
  return material;
}

async function load(url: string, plant: boolean) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.loadAsync(url);
  scene.updateMatrixWorld(true);
  for (const root of scene.children) {
    const pieces: Piece[] = [];
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const material = object.material as THREE.MeshStandardMaterial;
      if (plant) {
        const leaf = !object.name.includes("bark");
        material.side = leaf ? THREE.DoubleSide : THREE.FrontSide;
        material.roughness = leaf ? 0.46 : 0.85;
        // The scans were lit evenly; lamplight needs them a little brighter
        material.color.setScalar(1.35);
        sway(material);
      }
      pieces.push({ name: object.name, geometry: bake(object, 10), material });
    });
    models[root.name as PlantModel | PropModel] = pieces;
  }
}

export const loadModels = () => Promise.all([load("/tower/plants.glb", true), load("/tower/props.glb", false)]);

/* ------------------------------------------------------------ Logos of tools, for stickers */

export const icons = new Map<string, HTMLImageElement>();

export async function loadIcons() {
  const response = await fetch("/tower/icons.json");
  const sources: Record<string, string> = await response.json();
  await Promise.all(
    Object.entries(sources).map(async ([name, svg]) => {
      const image = new Image();
      image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
      await image.decode();
      icons.set(name, image);
    }),
  );
}
