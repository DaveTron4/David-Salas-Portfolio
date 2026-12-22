import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import "@fontsource/caprasimo";
import "@fontsource/vt323";
import "@fontsource-variable/dm-sans";
import "./tower.css";
import { cds, type Cd } from "./cds";
import { loadFonts } from "./art";
import Scene from "./Scene";

const TRAY_MS = 480;
const RETURN_MS = 1500;
const DISC_MS = 1800;

const REDUCED = "(prefers-reduced-motion: reduce)";

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED).matches);
  useEffect(() => {
    const query = window.matchMedia(REDUCED);
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** The list and details still work when the browser can't run WebGL. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? (
      <p className="tower-fallback">
        The 3D tower couldn't load in this browser. You can still browse every CD in the list.
      </p>
    ) : (
      this.props.children
    );
  }
}

const projectUrl = (cd: Cd) => (cd.kind === "project" ? (cd.liveUrl ?? cd.githubUrl) : null);

export default function TowerPage() {
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [out, setOut] = useState<ReadonlySet<number>>(new Set());
  const [active, setActive] = useState<number | null>(null);
  const [loaded, setLoaded] = useState<number | null>(null);
  /** CD described in the side panel. Set at once, before the animation catches up. */
  const [selected, setSelected] = useState<number | null>(null);
  const timers = useRef(new Map<string, number>());
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const pending = timers.current;
    let mounted = true;
    loadFonts().then(() => mounted && setReady(true));
    document.title = "CD Tower · David Salas";
    return () => {
      mounted = false;
      pending.forEach((id) => window.clearTimeout(id));
      pending.clear();
    };
  }, []);

  useEffect(() => {
    if (selected !== null) heading.current?.focus({ preventScroll: true });
  }, [selected]);

  /** One timer per key, so a newer action on the same CD replaces the older one. */
  const later = useCallback(
    (key: string, ms: number, run: () => void) => {
      window.clearTimeout(timers.current.get(key));
      timers.current.set(key, window.setTimeout(run, reducedMotion ? 0 : ms));
    },
    [reducedMotion],
  );
  const setTray = useCallback((i: number, isOut: boolean) => {
    setOut((prev) => {
      const next = new Set(prev);
      if (isOut) next.add(i);
      else next.delete(i);
      return next;
    });
  }, []);
  const slideInLater = useCallback(
    (i: number, ms: number) => later(`tray-${i}`, ms, () => setTray(i, false)),
    [later, setTray],
  );

  const close = useCallback(() => {
    window.clearTimeout(timers.current.get("open"));
    setSelected(null);
    setActive(null);
    if (selected !== null) slideInLater(selected, RETURN_MS);
  }, [selected, slideInLater]);

  const open = useCallback(
    (i: number) => {
      if (selected === i) return;
      if (selected !== null) slideInLater(selected, RETURN_MS);
      window.clearTimeout(timers.current.get(`tray-${i}`));
      setSelected(i);
      setActive(null);
      const alreadyOut = out.has(i);
      setTray(i, true);
      later("open", alreadyOut ? 0 : TRAY_MS, () => setActive(i));
    },
    [selected, out, later, setTray, slideInLater],
  );

  const toggleTray = useCallback(
    (i: number) => {
      window.clearTimeout(timers.current.get(`tray-${i}`));
      if (selected === i) close();
      else setTray(i, !out.has(i));
    },
    [selected, out, close, setTray],
  );

  const returnDisc = useCallback(
    (i: number) => {
      if (selected === i) return;
      setTray(i, true);
      slideInLater(i, DISC_MS);
    },
    [selected, setTray, slideInLater],
  );

  const load = useCallback(
    (i: number) => {
      if (loaded === i) return;
      if (loaded !== null) returnDisc(loaded);
      setLoaded(i);
      later("open", DISC_MS, () => {
        setActive(null);
        setSelected(null);
        slideInLater(i, RETURN_MS);
      });
    },
    [loaded, later, returnDisc, slideInLater],
  );

  const eject = useCallback(() => {
    if (loaded === null) return;
    returnDisc(loaded);
    setLoaded(null);
  }, [loaded, returnDisc]);

  const play = useCallback(() => {
    const url = loaded === null ? null : projectUrl(cds[loaded]);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  }, [loaded]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selected !== null) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, close]);

  const cd = selected === null ? null : cds[selected];
  const inPlayer = loaded === null ? null : cds[loaded];

  return (
    <main className="tower-page">
      <div className="tower-stage">
        {ready && (
          <SceneBoundary>
            <Scene
              {...{ out, active, loaded, toggleTray, open, load, eject, play, reducedMotion }}
            />
          </SceneBoundary>
        )}
      </div>

      <aside className="tower-panel">
        {cd && selected !== null ? (
          <Details
            cd={cd}
            headingRef={heading}
            inPlayer={loaded === selected}
            onLoad={() => load(selected)}
            onClose={close}
          />
        ) : (
          <>
            <h1>Pick a disc</h1>
            <p>Press a button on the tower to push a CD out, then click the CD to open it.</p>
            <CdList title="Projects" kind="project" loaded={loaded} onOpen={open} />
            <CdList title="Music" kind="music" loaded={loaded} onOpen={open} />
          </>
        )}

        <div className="tower-deck" aria-live="polite">
          <p className="tower-lcd">
            <span>{inPlayer ? inPlayer.title : "No disc"}</span>
            {inPlayer?.kind === "music" && <small>Sound is coming in the next version</small>}
          </p>
          {inPlayer && (
            <div className="tower-actions">
              {inPlayer.kind === "project" && (
                <a className="tower-primary" href={projectUrl(inPlayer)!} target="_blank" rel="noopener noreferrer">
                  {inPlayer.liveUrl ? "Play: open live site" : "Play: open GitHub"}
                </a>
              )}
              <button type="button" onClick={eject}>
                Eject
              </button>
            </div>
          )}
        </div>
      </aside>
    </main>
  );
}

function CdList({
  title,
  kind,
  loaded,
  onOpen,
}: {
  title: string;
  kind: Cd["kind"];
  loaded: number | null;
  onOpen: (i: number) => void;
}) {
  return (
    <section>
      <h2>{title}</h2>
      <ul className="tower-list">
        {cds.map((cd, i) =>
          cd.kind === kind ? (
            <li key={cd.id}>
              <button type="button" onClick={() => onOpen(i)}>
                <i style={{ background: cd.colors[0] }} aria-hidden="true" />
                {cd.title}
                {loaded === i && <small>In player</small>}
              </button>
            </li>
          ) : null,
        )}
      </ul>
    </section>
  );
}

function Details({
  cd,
  headingRef,
  inPlayer,
  onLoad,
  onClose,
}: {
  cd: Cd;
  headingRef: React.Ref<HTMLHeadingElement>;
  inPlayer: boolean;
  onLoad: () => void;
  onClose: () => void;
}) {
  return (
    <>
      <h1 ref={headingRef} tabIndex={-1}>
        {cd.title}
      </h1>
      {cd.kind === "project" ? (
        <>
          <p className="tower-summary">{cd.summary}</p>
          <p>{cd.description}</p>
          <ul className="tower-tech">
            {cd.technologies.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>
        </>
      ) : (
        <p className="tower-summary">{cd.track ?? "Song still to be picked"}</p>
      )}
      <div className="tower-actions">
        <button type="button" className="tower-primary" onClick={onLoad} disabled={inPlayer}>
          {inPlayer ? "In the player" : "Put in player"}
        </button>
        {cd.kind === "project" && (
          <a href={cd.githubUrl} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        )}
        <button type="button" onClick={onClose}>
          Put back
        </button>
      </div>
    </>
  );
}
