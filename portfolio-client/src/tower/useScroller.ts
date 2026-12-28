import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { invalidate } from "@react-three/fiber";
import { smooth } from "./layout";
import type { Flight } from "./Rig";
import { FIXED_PANEL } from "./view";

/* Scrolling runs through a section's panel first, then moves the room on to the next section.
   The room never rests between two sections, and nothing interrupts it on the way to one.
   On phones and tablets the page itself can't be scrolled by hand: the panel stays put, and each swipe moves the room one section. */

/** Section ids from top to bottom. */
export const SECTIONS = ["top", "work", "experience", "about", "contact"] as const;
export type SectionId = (typeof SECTIONS)[number];

const MOVE_MS = 1100;
/** Quiet time after which a wheel or trackpad starts a new gesture. */
const GESTURE_GAP = 180;
/** Wheel travel that moves on to the next section, and what it takes to move on within a gesture that already did something. */
const NUDGE = 20;
const PUSH = 420;
/** Input this soon after arriving was still meant for the move. */
const GRACE_MS = 150;
/** After arriving, how long a wheel that never stopped turning is still ignored. */
const REST_MS = 450;
/** Pixels a finger travels before it counts as a swipe. */
const SLOP = 6;
/** Share of the screen a finger crosses to move the room a whole section. */
const REACH = 0.6;
/** How far toward the next section a slow swipe has to get, and how fast a quick one is, in pixels per millisecond. */
const FAR = 0.16;
const QUICK = 0.35;
/** Keys and how many sections or screens they scroll. */
const KEYS: Record<string, number> = { ArrowDown: 0.16, ArrowUp: -0.16, PageDown: 0.85, PageUp: -0.85, " ": 0.85, Home: -Infinity, End: Infinity };

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
const ease = (t: number) => 0.4 * t + 0.6 * t * t * (3 - 2 * t);

interface Bounds {
  top: number;
  /** Scroll position where the end of the section's panel is in view. */
  end: number;
}
const boundsOf = (i: number): Bounds => {
  const section = document.getElementById(SECTIONS[i])!;
  const top = section.offsetTop;
  return { top, end: top + Math.max(0, section.offsetHeight - window.innerHeight) };
};

/** Section at a scroll position, plus how far it is toward the next one. */
function place(y: number) {
  for (let i = SECTIONS.length - 1; i >= 0; i--) {
    const { top, end } = boundsOf(i);
    // Browsers round scroll positions
    if (y >= top - 1) return i + (i < SECTIONS.length - 1 ? clamp((y - end - 1) / (window.innerHeight - 1), 0, 1) : 0);
  }
  return 0;
}

/** Something under the pointer that scrolls by itself, such as the panel on phones. */
function scrollsItself(target: EventTarget | null, delta: number) {
  for (let el = target instanceof Element ? target : null; el && el !== document.body; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
    if (delta > 0 ? el.scrollTop < el.scrollHeight - el.clientHeight - 1 : el.scrollTop > 0) return true;
  }
  return false;
}

interface Swipe {
  x: number;
  y: number;
  target: EventTarget | null;
  /** "room" moves the room, "still" holds everything, and "other" is left to the browser. */
  does?: "room" | "still" | "other";
  /** Scroll position it began at, and how far it may go. */
  from: number;
  low: number;
  high: number;
  lastY: number;
  lastTime: number;
  speed: number;
}

export function useScroller({
  progress,
  flight,
  locked,
  reducedMotion,
  onSection,
}: {
  /** Updated on every scroll: whole numbers rest at a section. */
  progress: RefObject<number>;
  flight: RefObject<Flight | null>;
  locked: boolean;
  reducedMotion: boolean;
  onSection: (i: number) => void;
}) {
  const state = useRef({ frame: 0, moving: false, glide: null as number | null, touching: false, idle: 0, direction: 1, at: 0, offset: 0, lastWheel: 0, lastSize: 0, pushed: 0, spent: false, arrived: false, landed: -Infinity, next: null as number | null });

  const read = useCallback(() => {
    const s = state.current;
    const y = window.scrollY;
    const p = place(y);
    if (p !== progress.current) s.direction = Math.sign(p - progress.current);
    progress.current = reducedMotion ? Math.round(p) : p;
    if (Number.isInteger(p)) {
      s.at = p;
      s.offset = y - boundsOf(p).top;
    }
    // Straight from one section to another, the ones in between don't count
    const direct = flight.current;
    const share = direct && (p - direct.from) / (direct.to - direct.from);
    onSection(direct ? (share! > 0.5 ? direct.to : direct.from) : Math.round(p));
    // Brings the fixed panel in as the room leaves the name, in step with the camera
    const last = direct ? Math.max(direct.from, direct.to) : 1;
    const rise = String(direct && Math.min(direct.from, direct.to) > 0 ? 1 : smooth(clamp(progress.current / last, 0, 1)));
    const { style } = document.documentElement;
    if (style.getPropertyValue("--rise") !== rise) style.setProperty("--rise", rise);
    invalidate();
  }, [progress, flight, reducedMotion, onSection]);

  const jump = useCallback(
    (y: number) => {
      window.scrollTo({ top: y, behavior: "instant" });
      read();
    },
    [read],
  );

  const again = useRef<(to: number) => void>(() => {});
  /** Moves to a section, by default to its beginning. While the room is moving, it goes there after arriving. */
  const go = useCallback(
    (to: number, atEnd = false) => {
      const s = state.current;
      if (s.moving) {
        s.next = to;
        return;
      }
      cancelAnimationFrame(s.frame);
      window.clearTimeout(s.idle);
      s.glide = null;
      const aim = () => boundsOf(to)[atEnd ? "end" : "top"];
      const from = window.scrollY;
      const p = place(from);
      flight.current = null;
      if (reducedMotion || Math.abs(aim() - from) < 2 || p === to) {
        return jump(aim());
      }
      const near = Math.round(p);
      if (Math.abs(p - near) < 0.02 && Math.abs(near - to) > 1) flight.current = { from: near, to };
      const time = flight.current ? MOVE_MS * 1.5 : MOVE_MS * clamp(Math.abs(p - to), 0.35, 1);
      s.moving = true;
      let start = 0;
      const step = (now: number) => {
        start ||= now;
        const t = Math.min(1, (now - start) / time);
        // Panels ahead can change size on the way, so aim again each time
        jump(from + (aim() - from) * ease(t));
        if (t < 1) {
          s.frame = requestAnimationFrame(step);
          return;
        }
        s.moving = false;
        s.landed = performance.now();
        flight.current = null;
        read();
        const { next } = s;
        s.next = null;
        if (next !== null && next !== to) again.current(next);
      };
      s.frame = requestAnimationFrame(step);
    },
    [flight, jump, read, reducedMotion],
  );

  useEffect(() => {
    again.current = go;
  }, [go]);

  /** Scrolls the current panel, or moves on once it has nothing left. Returns whether there was somewhere to go. */
  const scrollBy = useCallback(
    (delta: number) => {
      const s = state.current;
      const i = Math.round(place(window.scrollY));
      const { top, end } = boundsOf(i);
      const from = s.glide ?? window.scrollY;
      const to = clamp(from + delta, top, end);
      if (Math.abs(to - from) < 1) return false;
      if (reducedMotion) {
        jump(to);
        return true;
      }
      const running = s.glide !== null;
      s.glide = to;
      if (running) return true;
      let last = performance.now();
      const step = (now: number) => {
        if (s.glide === null) return;
        const y = window.scrollY;
        const next = y + (s.glide - y) * (1 - Math.exp(-Math.max(0, now - last) / 70));
        last = now;
        // Whole pixels, or the last part would never arrive
        const close = Math.abs(s.glide - next) < 1;
        jump(close ? s.glide : next);
        if (close) s.glide = null;
        else s.frame = requestAnimationFrame(step);
      };
      s.frame = requestAnimationFrame(step);
      return true;
    },
    [jump, reducedMotion],
  );

  useEffect(() => {
    const s = state.current;
    /** By when it happened, since a busy page gets to input late. */
    const duringMove = (e: Event) => s.moving || e.timeStamp < s.landed + GRACE_MS;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      const early = duringMove(e);
      if (!early && (Math.abs(e.deltaX) > Math.abs(e.deltaY) || scrollsItself(e.target, e.deltaY))) return;
      e.preventDefault();
      // When it happened, not when a busy page got to it
      const now = e.timeStamp;
      const delta = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1);
      const size = Math.abs(delta);
      if (now - s.lastWheel > GESTURE_GAP || Math.sign(delta) !== Math.sign(s.pushed || delta)) {
        s.pushed = 0;
        s.spent = s.arrived = false;
      }
      // Momentum fades; a hand that keeps scrolling doesn't
      const fading = size < s.lastSize * 0.98 || (size < 12 && size <= s.lastSize);
      s.lastWheel = now;
      s.lastSize = size;
      if (locked || early) {
        s.pushed = 0;
        s.spent = s.arrived = true;
        return;
      }
      // What is left of the push that brought us here shouldn't scroll the panel too
      if (s.arrived && (fading || now - s.landed < REST_MS)) return;
      s.arrived = false;
      if (scrollBy(delta)) {
        s.pushed = 0;
        s.spent = true;
        return;
      }
      if (!s.spent || !fading) s.pushed += delta;
      if (Math.abs(s.pushed) < (s.spent ? PUSH : NUDGE) || s.glide !== null) return;
      const i = Math.round(place(window.scrollY)) + Math.sign(delta);
      s.pushed = 0;
      s.spent = true;
      if (i >= 0 && i < SECTIONS.length) go(i, delta < 0);
    };
    const key = (e: KeyboardEvent) => {
      const screens = KEYS[e.key];
      if (!screens || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || locked) return;
      if (e.key === " " && e.target instanceof Element && e.target.closest("a, button, input")) return;
      const amount = e.key === " " && e.shiftKey ? -screens : screens;
      const early = duringMove(e);
      if (!early && scrollsItself(e.target, amount)) return;
      e.preventDefault();
      if (early) return;
      if (!Number.isFinite(amount)) return go(amount > 0 ? SECTIONS.length - 1 : 0);
      if (scrollBy(amount * window.innerHeight)) return;
      const i = Math.round(place(window.scrollY)) + Math.sign(amount);
      if (i >= 0 && i < SECTIONS.length && !e.repeat) go(i, amount < 0);
    };
    /** Finishes a move that a finger or the scrollbar left halfway. */
    const settle = () => {
      const p = place(window.scrollY);
      if (s.moving || s.touching || s.glide !== null || Number.isInteger(p)) return;
      const base = Math.floor(p);
      const forward = p - base > (s.direction > 0 ? 0.12 : 0.88);
      go(base + (forward ? 1 : 0), !forward);
    };
    const scrolled = () => {
      if (s.moving || s.glide !== null) return;
      read();
      window.clearTimeout(s.idle);
      s.idle = window.setTimeout(settle, 130);
    };
    const fixed = window.matchMedia(FIXED_PANEL);
    let swipe: Swipe | null = null;
    const swipeStart = (e: TouchEvent) => {
      // A second finger is a pinch
      if (e.touches.length > 1) return swipeEnd();
      const { clientX: x, clientY: y } = e.touches[0];
      swipe = { x, y, target: e.target, from: 0, low: 0, high: 0, lastY: y, lastTime: e.timeStamp, speed: 0, does: duringMove(e) ? "still" : undefined };
    };
    const swipeMove = (e: TouchEvent) => {
      // A swipe during a move does nothing, even if it lasts longer than the move
      if (swipe && swipe.does !== "room" && s.moving) swipe.does = "still";
      if (!swipe || (!fixed.matches && swipe.does !== "still")) return;
      const { clientX: x, clientY: y } = e.touches[0];
      if (!swipe.does) {
        const [across, down] = [swipe.x - x, swipe.y - y];
        if (Math.max(Math.abs(across), Math.abs(down)) < SLOP) return;
        const p = place(window.scrollY);
        const nowhere = down > 0 ? p >= SECTIONS.length - 1 : p <= 0;
        swipe.does = Math.abs(across) > Math.abs(down) || scrollsItself(swipe.target, down) ? "other" : locked || flight.current ? "still" : nowhere ? "other" : "room";
        if (swipe.does === "room") {
          s.glide = null;
          s.touching = true;
          swipe.from = window.scrollY;
          swipe.low = boundsOf(Math.max(0, Math.ceil(p) - 1)).top;
          swipe.high = boundsOf(Math.min(SECTIONS.length - 1, Math.floor(p) + 1)).top;
          swipe.y = swipe.lastY = y;
          swipe.lastTime = e.timeStamp;
        }
      }
      if (swipe.does === "other") return;
      if (e.cancelable) e.preventDefault();
      if (swipe.does === "still") return;
      const time = Math.max(1, e.timeStamp - swipe.lastTime);
      swipe.speed += ((swipe.lastY - y) / time - swipe.speed) * Math.min(1, time / 40);
      swipe.lastY = y;
      swipe.lastTime = e.timeStamp;
      jump(clamp(swipe.from + (swipe.y - y) / REACH, swipe.low, swipe.high));
    };
    const swipeEnd = (e?: TouchEvent) => {
      const done = swipe;
      swipe = null;
      if (done?.does !== "room") return;
      s.touching = false;
      const [start, p] = [place(done.from), place(window.scrollY)];
      // A finger that rested before letting go isn't flicking
      const speed = e && e.timeStamp - done.lastTime < 80 ? done.speed : 0;
      const forward = Math.abs(speed) > QUICK ? speed > 0 : p > start;
      const enough = Math.abs(speed) > QUICK || Math.abs(p - start) > FAR;
      go(enough ? (forward ? Math.ceil(p) : Math.floor(p)) : Math.round(start));
    };
    const touchStart = (e: TouchEvent) => {
      swipeStart(e);
      if (fixed.matches || s.moving) return;
      s.touching = true;
      cancelAnimationFrame(s.frame);
      s.glide = null;
    };
    const touchEnd = (e: TouchEvent) => {
      swipeEnd(e);
      if (fixed.matches) return;
      s.touching = e.touches.length > 0;
      window.clearTimeout(s.idle);
      s.idle = window.setTimeout(settle, 130);
    };
    /** Panels and windows change size: stay at the same spot of the same section. */
    const resized = () => {
      if (s.moving || s.glide !== null) return;
      const { top, end } = boundsOf(s.at);
      if (s.touching || !Number.isInteger(progress.current)) read();
      else jump(Math.min(top + s.offset, end));
    };
    window.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    window.addEventListener("scroll", scrolled, { passive: true });
    window.addEventListener("touchstart", touchStart, { passive: true });
    window.addEventListener("touchmove", swipeMove, { passive: false });
    window.addEventListener("touchend", touchEnd, { passive: true });
    window.addEventListener("touchcancel", touchEnd, { passive: true });
    const sizes = new ResizeObserver(resized);
    SECTIONS.forEach((id) => sizes.observe(document.getElementById(id)!));
    return () => {
      window.clearTimeout(s.idle);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("scroll", scrolled);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", swipeMove);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", touchEnd);
      sizes.disconnect();
    };
  }, [locked, scrollBy, go, jump, read, flight, progress]);

  // A link to a section opens there
  useLayoutEffect(() => {
    const s = state.current;
    const i = SECTIONS.indexOf(window.location.hash.slice(1) as SectionId);
    if (i > 0) jump(boundsOf(i).top);
    else read();
    return () => cancelAnimationFrame(s.frame);
    // Only on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return go;
}
