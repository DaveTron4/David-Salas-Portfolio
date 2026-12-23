import { useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";

/** Seconds of ambient movement so far. Shared by shaders and anything that moves on its own. */
export const time = { value: 0 };

const FPS = 30;
/** Average milliseconds per drawn frame above which the room holds still. */
const TOO_SLOW = 55;
const SAMPLE = 14;
const RETRY_MS = 5000;

/**
 * Keeps the room gently moving: leaves, the oscilloscope, steam, the neon sign.
 * It stops while the page is hidden, and rests on devices that can't keep up.
 */
export function Life({ still }: { still: boolean }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (still) return;
    let frame = 0;
    let last = performance.now();
    let first = 0;
    let drawn = 0;
    let slow = 0;
    let tries = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const gap = now - last;
      if (gap < 1000 / FPS - 4) return;
      last = now;
      if (document.hidden) {
        first = 0;
        return;
      }
      // Animation frames arrive late when drawing takes too long.
      if (!first) {
        first = now;
        drawn = 0;
      } else if (++drawn === SAMPLE) {
        slow = (now - first) / SAMPLE > TOO_SLOW ? slow + 1 : 0;
        first = 0;
        if (slow === 2) {
          cancelAnimationFrame(frame);
          slow = 0;
          // Perhaps something else was busy. Each try waits longer, and a few failures settle it.
          if (tries < 4) start = window.setTimeout(begin, RETRY_MS * 3 ** tries++);
          return;
        }
      }
      time.value += Math.min(gap, 100) / 1000;
      invalidate();
    };
    const begin = () => {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    // Let the first frames and their shaders settle before measuring.
    let start = window.setTimeout(begin, 2500);
    return () => {
      window.clearTimeout(start);
      cancelAnimationFrame(frame);
    };
  }, [still, invalidate]);
  return null;
}

/** Runs on every drawn frame with the ambient clock. */
export const useLife = (run: (seconds: number) => void) => useFrame(() => run(time.value));

/** Brightness of the neon sign. Mostly steady. Now and then the last letters stutter, as old transformers do. */
export function flicker(t: number) {
  const phase = t % 11;
  if (phase < 9.6) return 1 - 0.025 * (Math.sin(t * 61) > 0.4 ? 1 : 0);
  const n = Math.sin(Math.floor(phase * 17) * 91.7) * 0.5 + 0.5;
  return phase < 10.1 && n > 0.45 ? 0.5 : 1;
}
