import * as THREE from "three";
import { canvasTexture } from "./art";

/* Pictures in the frames, on the lockers and on the corkboard. All are files under public/. */

/** Framed pictures, by where they hang. Any of these can be swapped for a poster of David's. */
export const ART = {
  station1: "/tower/art/skating.webp",
  station2: "/tower/art/kandinsky.webp",
  station3: "/tower/photos/osaka-rain.webp",
  lockers: "/tower/art/wave.webp",
  board1: "/tower/photos/tokyo.webp",
  desk1: "/tower/art/zodiac.webp",
  desk2: "/tower/photos/koi.webp",
} satisfies Record<string, string>;
export type Art = keyof typeof ART;

/** Loose prints pinned to the corkboard. */
export const POSTCARDS = ["/tower/photos/sunset.webp", "/tower/photos/tranquilidad.webp"];

/** Photos from David's trips. Up to eight show, one on each locker. */
export const TRIP_PHOTOS: string[] = ["deer", "straw-hat", "torii", "crab", "train", "overlook", "jojo", "pine"].map((name) => `/tower/photos/${name}.webp`);
/** Photos for the corkboard. The first is Atlanta. */
export const BOARD_PHOTOS: string[] = ["/tower/photos/atlanta.webp", "/tower/photos/cafe.webp", "/tower/photos/beach.webp"];

/** Texture of the plush keychain. */
export const CHARM = "/tower/photos/charm.webp";
/** Cutout of the Rei plush. */
export const REI = "/tower/rei.webp";

const images = new Map<string, HTMLImageElement>();
export async function loadPictures() {
  await Promise.allSettled(
    [...Object.values(ART), ...POSTCARDS, ...TRIP_PHOTOS, ...BOARD_PHOTOS, CHARM, REI].map(async (file) => {
      const image = new Image();
      image.src = file;
      await image.decode();
      images.set(file, image);
    }),
  );
}
export const photoImage = (file: string | undefined) => (file ? images.get(file) : undefined);

/** The picture and its width over its height. A plain sheet shows if it didn't load. */
export function artTexture(art: Art): { texture: THREE.Texture; aspect: number } {
  const image = photoImage(ART[art]);
  if (!image) return { texture: canvasTexture(4, 4, (g) => g.fill()), aspect: 0.75 };
  const texture = new THREE.Texture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return { texture, aspect: image.naturalWidth / image.naturalHeight };
}
