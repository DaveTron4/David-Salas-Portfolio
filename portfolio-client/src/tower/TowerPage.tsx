import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/vt323";
import "./tower.css";
import { cds, type Cd } from "./cds";
import { loadKit } from "./kit";
import { findSong } from "./songs";
import { useMusic, type MusicStatus } from "./useMusic";
import Scene from "./Scene";

const TRAY_MS = 480;
const RETURN_MS = 1500;
const DISC_MS = 2300;
/** How long the open case stays up after its disc leaves for the player. */
const LIFT_MS = 550;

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

const SceneFallback = () => (
  <p className="tower-fallback">
    The 3D tower couldn't load in this browser. You can still browse every CD in the list.
  </p>
);

/** The list and details still work when the browser can't run WebGL. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? (
      <SceneFallback />
    ) : (
      this.props.children
    );
  }
}

const clock = (seconds: number) => `0:${String(seconds).padStart(2, "0")}`;

const MUSIC_TEXT: Record<MusicStatus, string> = {
  idle: "",
  loading: "Loading",
  playing: "Playing",
  paused: "Paused",
  error: "Preview unavailable",
};

/** The music CD before or after this one, looping around. */
const neighbor = (from: number | null, step: 1 | -1) => {
  let i = from ?? (step === 1 ? -1 : 0);
  do i = (i + step + cds.length) % cds.length;
  while (cds[i].kind !== "music");
  return i;
};

const projectUrl = (cd: Cd) => (cd.kind === "project" ? (cd.liveUrl ?? cd.githubUrl) : null);

export default function TowerPage() {
  const reducedMotion = useReducedMotion();
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [out, setOut] = useState<ReadonlySet<number>>(new Set());
  const [active, setActive] = useState<number | null>(null);
  const [loaded, setLoaded] = useState<number | null>(null);
  /** CD described in the side panel. Set at once, before the animation catches up. */
  const [selected, setSelected] = useState<number | null>(null);
  const timers = useRef(new Map<string, number>());
  const music = useMusic();
  const { prepare, start, toggle, stop, clear } = music;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const pending = timers.current;
    let mounted = true;
    loadKit().then(
      () => mounted && setStatus("ready"),
      () => mounted && setStatus("failed"),
    );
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
      // Look the song up now, so it is ready when the disc lands.
      const cd = cds[i];
      if (cd.kind === "music") findSong(cd.appleId).catch(() => {});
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
      if (selected !== null && selected !== i) slideInLater(selected, RETURN_MS);
      setTray(i, true);
      setLoaded(i);
      const cd = cds[i];
      window.clearTimeout(timers.current.get("music"));
      if (cd.kind === "music") {
        prepare();
        later("music", DISC_MS, () => start(cd.appleId));
      } else clear();
      later("open", LIFT_MS, () => {
        setActive(null);
        setSelected(null);
        slideInLater(i, RETURN_MS);
      });
    },
    [loaded, selected, later, returnDisc, setTray, slideInLater, prepare, start, clear],
  );

  const eject = useCallback(() => {
    if (loaded === null) return;
    window.clearTimeout(timers.current.get("music"));
    clear();
    returnDisc(loaded);
    setLoaded(null);
  }, [loaded, returnDisc, clear]);

  const play = useCallback(() => {
    if (loaded === null) return;
    const cd = cds[loaded];
    // After a failed lookup, play tries again.
    if (cd.kind === "music") return music.status === "error" ? start(cd.appleId) : toggle();
    window.open(projectUrl(cd)!, "_blank", "noopener,noreferrer");
  }, [loaded, music.status, start, toggle]);

  const controls = useMemo(
    () => ({
      play,
      eject,
      stop,
      pause: toggle,
      previous: () => load(neighbor(loaded, -1)),
      next: () => load(neighbor(loaded, 1)),
    }),
    [play, eject, stop, toggle, load, loaded],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selected !== null) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, close]);

  const cd = selected === null ? null : cds[selected];
  const inPlayer = loaded === null ? null : cds[loaded];
  const playing = inPlayer?.kind === "project" || music.status === "playing";
  const readout = !inPlayer
    ? ""
    : inPlayer.kind === "project"
      ? inPlayer.liveUrl
        ? "PLAY: SITE"
        : "PLAY: GITHUB"
      : music.status === "playing"
        ? clock(music.seconds)
        : music.status === "error"
          ? "NO AUDIO"
          : MUSIC_TEXT[music.status].toUpperCase();

  return (
    <main className="tower-page">
      <div className="tower-stage">
        {status === "failed" && <SceneFallback />}
        {status === "ready" && (
          <SceneBoundary>
            <Scene
              {...{ out, active, loaded, toggleTray, open, load, controls, readout, playing, reducedMotion }}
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
            {inPlayer?.kind === "music" && (
              <small>
                {inPlayer.track}
                <br />
                {MUSIC_TEXT[music.status]}
                {music.status !== "error" && <span aria-hidden="true"> {clock(music.seconds)}</span>}
              </small>
            )}
          </p>
          {inPlayer && (
            <div className="tower-actions">
              {inPlayer.kind === "project" && (
                <a className="tower-primary" href={projectUrl(inPlayer)!} target="_blank" rel="noopener noreferrer">
                  {inPlayer.liveUrl ? "Play: open live site" : "Play: open GitHub"}
                </a>
              )}
              {inPlayer.kind === "music" && (
                <>
                  <button
                    type="button"
                    className="tower-primary"
                    onClick={play}
                    disabled={music.status === "loading"}
                  >
                    {music.status === "playing" ? "Pause" : music.status === "error" ? "Try again" : "Play"}
                  </button>
                  <button type="button" onClick={controls.next}>
                    Next CD
                  </button>
                </>
              )}
              <button type="button" onClick={eject}>
                Eject
              </button>
            </div>
          )}
          {inPlayer?.kind === "music" && music.song && (
            <p className="tower-credit">
              30-second preview.{" "}
              <a href={music.song.pageUrl} target="_blank" rel="noopener noreferrer">
                Full song on Apple Music
              </a>
            </p>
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
        <p className="tower-summary">{cd.track}</p>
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
