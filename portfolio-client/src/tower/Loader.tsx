import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import "./loader.css";
import { useProgress } from "./progress";
import { GLYPHS, SIGNS, TUBE, type Point, type Stroke } from "./sign";
import { introPlace, useLayout } from "./view";

/** Same bends as the 3D tubes, which three.js traces from the same strokes. */
function draw(stroke: Stroke): string {
  const p = ([x, y]: Point) => `${+x.toFixed(4)} ${+(1 - y).toFixed(4)}`;
  if ("arc" in stroke) {
    const [cx, cy, rx, ry, from, to] = stroke.arc;
    const at = (angle: number) => p([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)]);
    return `M${at(from)}A${rx} ${ry} 0 ${to - from > Math.PI ? 1 : 0} 0 ${at(to)}`;
  }
  if ("curve" in stroke) {
    const c = stroke.curve;
    const near = (i: number) => c[Math.min(Math.max(i, 0), c.length - 1)];
    const pull = (from: Point, a: Point, b: Point, by: number): Point => [from[0] + (b[0] - a[0]) * by, from[1] + (b[1] - a[1]) * by];
    return `M${p(c[0])}` + c.slice(1).map((end, i) => `C${p(pull(c[i], near(i - 1), end, 1 / 6))} ${p(pull(end, c[i], near(i + 2), -1 / 6))} ${p(end)}`).join("");
  }
  const { at, round = 0 } = stroke;
  const toward = (from: Point, to: Point): Point => {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const by = round / Math.hypot(dx, dy);
    return [from[0] + dx * by, from[1] + dy * by];
  };
  return `M${p(at[0])}` + at.slice(1, -1).map((corner, i) => `L${p(toward(corner, at[i]))}Q${p(corner)} ${p(toward(corner, at[i + 2]))}`).join("") + `L${p(at[at.length - 1])}`;
}

const PATHS = Object.fromEntries(Object.entries(GLYPHS).map(([char, { strokes }]) => [char, strokes.map(draw).join("")]));
/** Room around each letter for the thickness of its tubes. */
const PAD = 0.15;
const boxOf = (char: string) => `${-PAD} ${-PAD} ${GLYPHS[char].w + PAD * 2} ${1 + PAD * 2}`;

/** The tubes stand this far off the wall. */
const OUT = 0.53;
const STEP_MS = 45;

/** The neon name in the dark. Its letters light up as the page loads, exactly where the room shows them. */
export default function Loader() {
  const { stacked, inset } = useLayout();
  const screen = useRef<HTMLDivElement>(null!);
  const [[width, height], setSize] = useState([1, 1]);
  const { cap, letters } = SIGNS[stacked ? "stacked" : "wide"];
  const progress = useProgress();
  const wanted = Math.floor(progress * letters.length);
  const [lit, setLit] = useState(0);
  const done = lit === letters.length;

  // Measured here because the window's own width counts the space kept for the scrollbar
  useLayoutEffect(() => {
    const update = () => setSize([screen.current.clientWidth, screen.current.clientHeight]);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (lit >= wanted) return;
    const timer = window.setTimeout(() => setLit(lit + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [lit, wanted]);

  const { y, scale } = introPlace(width, height - inset.top, stacked, OUT);
  const style = { top: inset.top + y, fontSize: cap * scale, "--tube": (TUBE * 2) / cap, "--lit": lit / letters.length } as CSSProperties;
  return (
    <div ref={screen} className={done ? "loader is-done" : "loader"} role="status">
      {!done && <span>Loading the room</span>}
      <div className="loader-sign" style={style} aria-hidden="true">
        {letters.map(({ char, x, y }, i) => {
          const place = { left: `${x - PAD}em`, top: `${-y - 1 - PAD}em`, width: `${GLYPHS[char].w + PAD * 2}em`, height: `${1 + PAD * 2}em` };
          return (
            <div key={i} className={i < lit ? "is-lit" : undefined} style={place}>
              <svg viewBox={boxOf(char)}>
                <path d={PATHS[char]} />
              </svg>
              <svg viewBox={boxOf(char)}>
                <path d={PATHS[char]} />
                <path d={PATHS[char]} />
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}
