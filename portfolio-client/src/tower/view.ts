import { useEffect, useState } from "react";

/* How the page and the camera fit the window. The loading screen needs this too, so this file stays free of three.js. */

/** Parts of the canvas the page covers, in pixels. */
export interface Inset {
  right: number;
  bottom: number;
  /** Height of the bar of links. */
  top: number;
}

interface Layout {
  stacked: boolean;
  inset: Inset;
}

/** Screens where the panel stays put and swaps its content, instead of scrolling with the page. Same query as in home.css and index.css. */
export const FIXED_PANEL = "(max-width: 860px), (pointer: coarse)";

/** Must agree with the sizes of the panel and the links in home.css. */
function measure(): Layout {
  const { innerWidth: w, innerHeight: h } = window;
  const narrow = w <= 860;
  const top = narrow ? 56 : 64;
  // A phone on its side has more room beside the scene than under it
  const under = narrow && w / h <= 1.3;
  return {
    stacked: w / h < 1.1,
    inset: under ? { top, right: 0, bottom: Math.round(h * 0.48) } : { top, right: 368, bottom: 0 },
  };
}

export function useLayout() {
  const [layout, setLayout] = useState(measure);
  useEffect(() => {
    const update = () =>
      setLayout((old) => {
        const next = measure();
        const same =
          old.stacked === next.stacked &&
          old.inset.top === next.inset.top &&
          old.inset.right === next.inset.right &&
          old.inset.bottom === next.inset.bottom;
        return same ? old : next;
      });
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return layout;
}

const HALF_FOV = 12;
export const HALF = Math.tan((HALF_FOV * Math.PI) / 180);
export const FOV = HALF_FOV * 2;

/** How far the camera is under the point it looks at in the first view. */
export const INTRO_DROP = 0.5;

/** First view: the name and its lamps fill the top; below them the wall stays free for the text. */
export function introShot(width: number, height: number, stacked: boolean) {
  const aspect = width / height;
  const tall = stacked ? Math.max(4.9 / aspect, 9.4) : Math.max(14.8 / aspect, 9.8);
  return {
    /** From the name down to the point the camera looks at. */
    below: tall / 2 - 3.3,
    /** From the wall back to the camera. */
    back: tall / (2 * HALF),
  };
}

/** Where the first view shows a point straight out from the middle of the name: pixels down from the top of the area, and pixels per scene unit there. */
export function introPlace(width: number, height: number, stacked: boolean, out: number) {
  const { below, back } = introShot(width, height, stacked);
  const length = Math.hypot(back, INTRO_DROP);
  const [up, forward] = [below + INTRO_DROP, back - out];
  const depth = (up * INTRO_DROP + forward * back) / length;
  const scale = height / (2 * HALF * depth);
  return { y: height / 2 - ((up * back - forward * INTRO_DROP) / length) * scale, scale };
}
