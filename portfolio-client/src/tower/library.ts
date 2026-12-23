import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTexture, noise } from "./art";

/* Books in the room. Covers are real; spines are made from the edge of each cover. */

interface Series {
  kind: "novel" | "manual" | "manga";
  author: string;
  /** Used for the spine, and for the cover until there is a picture of it. */
  color: string;
  ink: string;
}
export interface BookInfo extends Series {
  id: string;
  title: string;
  volume?: number;
}

const book = (id: string, title: string, series: Series): BookInfo => ({ id, title, ...series });
const volumes = (id: string, title: string, series: Series, numbers: number[]): BookInfo[] =>
  numbers.map((volume) => ({ id: `${id}-${volume}`, title, volume, ...series }));

const kuang = (color: string, ink: string): Series => ({ kind: "novel", author: "R. F. Kuang", color, ink });
const manual = (author: string, color: string, ink: string): Series => ({ kind: "manual", author, color, ink });

/** The order of the pictures in public/tower/books/covers.webp, left to right and then down. */
export const BOOKS: BookInfo[] = [
  book("poppy-war", "The Poppy War", kuang("#d5602c", "#fff6e6")),
  book("dragon-republic", "The Dragon Republic", kuang("#2f6f93", "#f3f1e6")),
  book("burning-god", "The Burning God", kuang("#9c8fb5", "#201a2c")),
  book("babel", "Babel", kuang("#22211f", "#e9dcc0")),
  book("yellowface", "Yellowface", kuang("#f2cf1d", "#17130c")),
  book("katabasis", "Katabasis", kuang("#28323a", "#e8c98a")),
  book("pragmatic", "The Pragmatic Programmer", manual("Hunt, Thomas", "#24211e", "#e8d9b0")),
  book("clean-code", "Clean Code", manual("Robert C. Martin", "#1d2a3a", "#f0ece0")),
  book("design-things", "The Design of Everyday Things", manual("Don Norman", "#e2b21c", "#1d1a14")),
  book("grokking", "Grokking Algorithms", manual("Aditya Bhargava", "#e6e1d2", "#26324c")),
  ...volumes("onepiece", "One Piece", { kind: "manga", author: "Eiichiro Oda", color: "#e9dfc4", ink: "#b3261c" }, [1, 5, 21, 37, 59, 77]),
  ...volumes("berserk", "Berserk", { kind: "manga", author: "Kentaro Miura", color: "#141315", ink: "#d8d2c4" }, [1, 2, 3, 6, 8, 11, 12]),
  ...volumes("evangelion", "Evangelion", { kind: "manga", author: "Yoshiyuki Sadamoto", color: "#4a2a80", ink: "#8be34c" }, [1, 2, 3, 9, 10, 11, 13, 14]),
  ...volumes("gto", "GTO", { kind: "manga", author: "Toru Fujisawa", color: "#d9a21d", ink: "#1b1712" }, [1, 2, 3, 4, 5, 6, 7, 8]),
  ...volumes("dragonball", "Dragon Ball", { kind: "manga", author: "Akira Toriyama", color: "#e9731c", ink: "#fff3d6" }, [1, 3, 4, 6, 7, 9, 11, 12]),
  // Hardcovers, in three of its parts
  ...volumes("jojo3", "JoJo Part 3", { kind: "manga", author: "Hirohiko Araki", color: "#15161c", ink: "#f0ede4" }, [1, 3, 7]),
  ...volumes("jojo4", "JoJo Part 4", { kind: "manga", author: "Hirohiko Araki", color: "#5b1a6b", ink: "#f6d25c" }, [1, 4, 7]),
  ...volumes("jojo5", "JoJo Part 5", { kind: "manga", author: "Hirohiko Araki", color: "#a4661a", ink: "#fff3d6" }, [1, 5]),
];

/** Width, height and thickness in scene units: a hardcover, a paperback manual and a tankobon. */
const SIZES = { novel: [1.56, 2.35, 0.42], manual: [1.78, 2.35, 0.34], manga: [1.27, 1.9, 0.2] } as const;
export const sizeOf = ({ kind }: BookInfo) => SIZES[kind];
export const findBook = (id: string) => {
  const found = BOOKS.find((b) => b.id === id);
  if (!found) throw new Error(`No book called ${id} in library.ts`);
  return found;
};

/* One picture holds every cover with its spine beside it, so all books are one material. */
const [COVER_W, SPINE_W, CELL_H] = [224, 64, 336];
const CELL_W = COVER_W + SPINE_W;
const COLUMNS = 14;
const ROWS = Math.ceil((BOOKS.length + 1) / COLUMNS);
const cellOf = (i: number) => [(i % COLUMNS) * CELL_W, Math.floor(i / COLUMNS) * CELL_H] as const;

const FONT = '"Barlow Condensed"';
export let bookMaterial: THREE.Material;

function drawCover(g: CanvasRenderingContext2D, { title, author, volume, color, ink }: BookInfo, x: number, y: number) {
  g.fillStyle = color;
  g.fillRect(x, y, COVER_W, CELL_H);
  g.fillStyle = ink;
  g.textAlign = "center";
  title.toUpperCase().split(" ").forEach((word, i) => {
    g.font = `700 52px ${FONT}`;
    g.fillText(word, x + COVER_W / 2, y + 74 + i * 50, COVER_W - 30);
  });
  g.font = `600 22px ${FONT}`;
  g.fillText(author.toUpperCase(), x + COVER_W / 2, y + CELL_H - 24, COVER_W - 30);
  if (volume) {
    g.font = `700 90px ${FONT}`;
    g.fillText(String(volume), x + COVER_W / 2, y + CELL_H - 80);
  }
}

function drawSpine(g: CanvasRenderingContext2D, { title, author, volume, kind, ink }: BookInfo, x: number, y: number) {
  const left = x + COVER_W;
  // The cover's own edge, stretched, so the art seems to wrap around
  g.imageSmoothingQuality = "high";
  g.drawImage(g.canvas, x + 2, y, 9, CELL_H, left, y, SPINE_W, CELL_H);
  const [r, green, b] = g.getImageData(left, y, SPINE_W, CELL_H).data.reduce((sum, v, i) => ((sum[i % 4] += v / (SPINE_W * CELL_H)), sum), [0, 0, 0, 0]);
  const light = r * 0.3 + green * 0.59 + b * 0.11;
  // Keep the title readable whatever the art does behind it
  g.fillStyle = light > 135 ? "rgba(255,250,238,.42)" : "rgba(10,8,8,.42)";
  g.fillRect(left, y, SPINE_W, CELL_H);
  const inkLight = parseInt(ink.slice(1, 3), 16) * 0.3 + parseInt(ink.slice(3, 5), 16) * 0.59 + parseInt(ink.slice(5, 7), 16) * 0.11;
  g.fillStyle = Math.abs(inkLight - light) > 85 ? ink : light > 135 ? "#17130f" : "#fbf3e2";
  g.textBaseline = "middle";
  g.save();
  g.translate(left + SPINE_W / 2, y + CELL_H / 2);
  g.rotate(Math.PI / 2);
  g.textAlign = "left";
  g.font = `700 ${kind === "manga" ? 46 : 38}px ${FONT}`;
  g.fillText(title.toUpperCase(), -CELL_H / 2 + 16, 3, volume ? 210 : 225);
  g.font = `600 18px ${FONT}`;
  if (!volume) {
    g.textAlign = "right";
    g.fillText(author.split(" ").at(-1)!.toUpperCase(), CELL_H / 2 - 14, 2, 70);
  }
  g.restore();
  if (volume) {
    g.textAlign = "center";
    g.font = `700 44px ${FONT}`;
    g.fillText(String(volume), left + SPINE_W / 2, y + CELL_H - 32, SPINE_W - 8);
  }
  // Rounded back
  const round = g.createLinearGradient(left, 0, left + SPINE_W, 0);
  ["rgba(0,0,0,.45)", "rgba(255,255,255,.12)", "rgba(0,0,0,.05)", "rgba(0,0,0,.45)"].forEach((c, i) => round.addColorStop(i / 3, c));
  g.fillStyle = round;
  g.fillRect(left, y, SPINE_W, CELL_H);
  g.textBaseline = "alphabetic";
}

/** Needs the fonts, so it runs once they are ready. */
export async function loadBooks(fonts: Promise<unknown>) {
  const covers = new Image();
  covers.src = "/tower/books/covers.webp";
  await Promise.all([fonts, covers.decode().catch(() => {})]);
  const map = canvasTexture(COLUMNS * CELL_W, ROWS * CELL_H, (g, w, h) => {
    BOOKS.forEach((info, i) => {
      const [x, y] = cellOf(i);
      drawCover(g, info, x, y);
      if (covers.naturalWidth)
        g.drawImage(covers, (i % COLUMNS) * COVER_W, Math.floor(i / COLUMNS) * CELL_H, COVER_W, CELL_H, x, y, COVER_W, CELL_H);
      drawSpine(g, info, x, y);
    });
    // Edges of pages
    const [x, y] = cellOf(BOOKS.length);
    g.fillStyle = "#d8ccb0";
    g.fillRect(x, y, CELL_W, CELL_H);
    for (let k = 0; k < CELL_W; k += 2) {
      g.fillStyle = `rgba(80,55,25,${Math.random() * 0.35})`;
      g.fillRect(x + k, y, 1, CELL_H);
    }
    noise(g, w, h, w / 3, h / 3, 0.08);
  }, true, true);
  bookMaterial = new THREE.MeshStandardMaterial({ map, roughness: 0.52 });
}

/** Closed book standing on y = 0 with its spine toward +z. */
function standing(info: BookInfo) {
  const [w, h, t] = sizeOf(info);
  const geometry = new THREE.BoxGeometry(t, h, w).translate(0, h / 2, 0);
  const uv = geometry.attributes.uv;
  const [cx, cy] = cellOf(BOOKS.indexOf(info));
  const [px, py] = cellOf(BOOKS.length);
  const [tw, th] = [COLUMNS * CELL_W, ROWS * CELL_H];
  // Japanese books open from the other side
  const front = info.kind === "manga" ? 1 : 0;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4);
    const [u, v] = [uv.getX(i), 1 - uv.getY(i)];
    const at =
      face === front
        ? [cx + 2 + u * (COVER_W - 4), cy + 2 + v * (CELL_H - 4)]
        : face === 1 - front
          ? [cx + 4 + u * 3, cy + 2 + v * (CELL_H - 4)]
          : face === 4
            ? [cx + COVER_W + 2 + u * (SPINE_W - 4), cy + 2 + v * (CELL_H - 4)]
            : [px + 4 + u * 100, py + 4 + v * 100];
    uv.setXY(i, at[0] / tw, 1 - at[1] / th);
  }
  return geometry;
}

export type Pose = "spine" | "front" | "flat";
export interface Placed {
  id: string;
  at: [number, number, number];
  pose?: Pose;
  /** Radians around the vertical axis. */
  turn?: number;
  /** Radians sideways, for a book leaning on its neighbor. */
  lean?: number;
  /** Radians backward, for a book leaning on the wall. */
  back?: number;
}

/** Many books as one mesh. */
export const bookGeometry = (books: Placed[]) =>
  mergeGeometries(
    books.map(({ id, at, pose = "spine", turn = 0, lean = 0, back = 0 }) => {
      const info = findBook(id);
      const [, , t] = sizeOf(info);
      const manga = info.kind === "manga";
      const geometry = standing(info);
      if (pose === "front") geometry.rotateY(manga ? Math.PI / 2 : -Math.PI / 2);
      // Lying down with the title on its spine upright, spine to the left
      if (pose === "flat") geometry.translate(0, -sizeOf(info)[1] / 2, 0).rotateZ(Math.PI / 2).rotateY(-Math.PI / 2).translate(0, t / 2, 0);
      if (lean) geometry.translate(-Math.sign(lean) * -t * 0.5, 0, 0).rotateZ(lean).translate(Math.sign(lean) * -t * 0.5, 0, 0);
      if (back) geometry.rotateX(-back);
      return geometry.rotateY(turn).translate(...at);
    }),
  );

/** Lines books up from `x`, spines out, each a little further in or out than the last. */
export function lineUp(ids: string[], x: number, y: number, z: number): Placed[] {
  let at = x;
  return ids.map((id, i) => {
    const t = sizeOf(findBook(id))[2];
    const placed: Placed = { id, at: [at + t / 2, y, z + ((i * 7) % 5) * 0.012] };
    at += t + 0.008;
    return placed;
  });
}
