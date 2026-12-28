import { Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/covered-by-your-grace";
import "@fontsource/vt323";
import "./home.css";
import { cds, type Cd } from "./cds";
import { loadKit } from "./kit";
import { findSong } from "./songs";
import { sfx } from "./sfx";
import { useSfx } from "./useSfx";
import { useMusic, type MusicStatus } from "./useMusic";
import AboutPanel from "./AboutPanel";
import ContactPanel from "./ContactPanel";
import ExperiencePanel from "./ExperiencePanel";
import Nav from "./Nav";
import Pills from "./Pills";
import { github, linkedin, resume } from "./links";
import { reach } from "./progress";
import type { Flight } from "./Rig";
import Scene from "./Scene";
import { useLayout } from "./view";
import { SECTIONS, useScroller, type SectionId } from "./useScroller";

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
class SceneBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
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

export default function HomePage() {
  const reducedMotion = useReducedMotion();
  /** "built" has everything loaded but not on screen yet. */
  const [status, setStatus] = useState<"loading" | "built" | "ready" | "failed">("loading");
  const [out, setOut] = useState<ReadonlySet<number>>(new Set());
  const [active, setActive] = useState<number | null>(null);
  const [loaded, setLoaded] = useState<number | null>(null);
  /** CD described in the side panel. Set at once, before the animation catches up. */
  const [selected, setSelected] = useState<number | null>(null);
  const timers = useRef(new Map<string, number>());
  const music = useMusic();
  const { prepare, start, toggle, stop, clear } = music;
  const heading = useRef<HTMLHeadingElement>(null);
  const discPanel = useRef<HTMLElement>(null);
  const listTop = useRef(0);
  const progress = useRef(0);
  const flight = useRef<Flight | null>(null);
  /** 0 intro, 1 projects and music, 2 experience, 3 about, 4 contact. */
  const [section, setSection] = useState(0);
  const [openJob, setOpenJob] = useState<number | null>(null);
  const { stacked, inset } = useLayout();
  const locked = openJob !== null || selected !== null || status === "loading" || status === "built";
  const go = useScroller({ progress, flight, locked, reducedMotion, onSection: setSection });
  const goTo = useCallback((id: SectionId) => go(SECTIONS.indexOf(id)), [go]);

  useEffect(() => {
    const pending = timers.current;
    let mounted = true;
    loadKit().then(
      () => mounted && setStatus("built"),
      () => mounted && setStatus("failed"),
    );
    document.title = "David Salas · Software Engineer";
    return () => {
      mounted = false;
      pending.forEach((id) => window.clearTimeout(id));
      pending.clear();
    };
  }, []);

  // Lights the rest of the sign on the loading screen, which then leaves
  useEffect(() => {
    if (status === "ready" || status === "failed") reach(1);
  }, [status]);

  // A fixed panel starts at its beginning in each section and for each CD, and the list comes back where it was
  useEffect(() => {
    document.querySelector(`#${SECTIONS[section]} .tower-panel`)?.scrollTo({ top: 0 });
  }, [section]);
  useLayoutEffect(() => {
    discPanel.current?.scrollTo({ top: selected === null ? listTop.current : 0 });
  }, [selected]);

  useEffect(() => {
    if (selected !== null) heading.current?.focus({ preventScroll: true });
  }, [selected]);

  // The page holds still under the loading screen and while a locker or a CD is open
  useEffect(() => {
    document.documentElement.classList.toggle("is-locked", locked);
    return () => document.documentElement.classList.remove("is-locked");
  }, [locked]);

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
      goTo("work");
      if (selected !== null) slideInLater(selected, RETURN_MS);
      else listTop.current = discPanel.current?.scrollTop ?? 0;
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
    [selected, out, later, setTray, slideInLater, goTo],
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
    () => {
      const button = (run: () => void) => () => {
        sfx.button();
        run();
      };
      return {
        play: button(play),
        eject: button(eject),
        stop: button(stop),
        pause: button(toggle),
        previous: button(() => load(neighbor(loaded, -1))),
        next: button(() => load(neighbor(loaded, 1))),
      };
    },
    [play, eject, stop, toggle, load, loaded],
  );

  // Tidy up on the way out: put the open case back, close the open locker.
  const [left, setLeft] = useState(section);
  if (left !== section) {
    setLeft(section);
    if (section !== 2) setOpenJob(null);
  }
  const tidied = useRef(section);
  useEffect(() => {
    if (tidied.current === section) return;
    tidied.current = section;
    if (section !== 1 && selected !== null) close();
  }, [section, selected, close]);

  useSfx({ out, active, loaded, openJob }, section === 1, reducedMotion);

  const showJob = useCallback((i: number) => {
    goTo("experience");
    setOpenJob(i);
  }, [goTo]);
  const toggleJob = useCallback((i: number) => {
    goTo("experience");
    setOpenJob((current) => (current === i ? null : i));
  }, [goTo]);
  const back = useCallback(() => {
    setOpenJob(null);
    if (selected !== null) close();
  }, [selected, close]);

  /** Links within the page. */
  const follow = (e: MouseEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const hash = (e.target as Element).closest("a")?.getAttribute("href");
    const id = SECTIONS.find((name) => hash === `#${name}`);
    if (!id) return;
    e.preventDefault();
    back();
    history.replaceState(history.state, "", id === "top" ? window.location.pathname : hash);
    goTo(id);
    document.getElementById(id)!.focus({ preventScroll: true });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [back]);

  const showRoom = useCallback(() => setStatus((now) => (now === "built" ? "ready" : now)), []);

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
    <main className="home-page" onClick={follow}>
      <Nav section={section} />
      <div className="home-stage">
        {status === "failed" && <SceneFallback />}
        {(status === "built" || status === "ready") && (
          <SceneBoundary onFail={() => setStatus("failed")}>
            <Scene
              playing={playing && section === 1}
              {...{ out, active, loaded, toggleTray, open, load, controls, readout, reducedMotion, progress, flight, inset, stacked, openJob, toggleJob }}
              onBack={back}
              onReady={showRoom}
            />
          </SceneBoundary>
        )}
      </div>

      {/* Stays behind the content of the panels where they are fixed */}
      <div className="panel-sheet" />

      <section className="intro" id="top" tabIndex={-1} aria-label="Introduction">
        {/* The room shows the name in neon; this copy is for screen readers and browsers without 3D. */}
        <h1 className={status === "failed" ? undefined : "visually-hidden"}>David Salas Carrascal</h1>
        <div className="intro-text">
          <p>
            I'm a software engineer in Atlanta. I build full-stack web apps that make people's jobs easier.
          </p>
          <div className="tower-actions">
            <a className="tower-primary" href="#work">
              See my projects
            </a>
            <a href="#contact">Contact me</a>
          </div>
          {/* Wider screens have these in the bar at the top */}
          <p className="intro-links">
            {[github, linkedin, resume].map(({ label, href }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            ))}
          </p>
        </div>
      </section>

      <section className={section === 1 ? "work is-current" : "work"} id="work" tabIndex={-1} aria-label="Projects and music">
      <aside className={cd ? "tower-panel is-open" : "tower-panel"} ref={discPanel}>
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
            <h2>Pick a disc</h2>
            <p>Press a button on the tower to push a CD out, then click the CD to open it.</p>
            <CdList title="Projects" kind="project" loaded={loaded} onOpen={open} />
            <CdList title="Music" kind="music" loaded={loaded} onOpen={open} />
          </>
        )}

        <div className={inPlayer ? "tower-deck" : "tower-deck is-empty"} aria-live="polite">
          <p className="tower-lcd">
            <span>{inPlayer ? inPlayer.title : "No disc"}</span>
            {inPlayer?.kind === "music" && (
              <small>
                {inPlayer.track}{" "}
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
                    onClick={controls.play}
                    disabled={music.status === "loading"}
                  >
                    {music.status === "playing" ? "Pause" : music.status === "error" ? "Try again" : "Play"}
                  </button>
                  <button type="button" onClick={controls.next}>
                    Next CD
                  </button>
                </>
              )}
              <button type="button" onClick={controls.eject}>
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
      </section>

      <section className={section === 2 ? "work is-current" : "work"} id="experience" tabIndex={-1} aria-label="Experience and skills">
        <ExperiencePanel openJob={openJob} onOpen={showJob} onClose={() => setOpenJob(null)} />
      </section>

      <section className={section === 3 ? "work is-current" : "work"} id="about" tabIndex={-1} aria-label="About">
        <AboutPanel />
      </section>

      <section className={section === 4 ? "work is-current" : "work"} id="contact" tabIndex={-1} aria-label="Contact">
        <ContactPanel />
      </section>

      {section !== 1 && inPlayer?.kind === "music" && (
        <div className={section > 1 ? "mini-player beside-panel" : "mini-player"}>
          <p className="tower-lcd">
            <span>{inPlayer.title}</span>
            <small>{inPlayer.track}</small>
          </p>
          <button type="button" onClick={controls.play} disabled={music.status === "loading"}>
            {music.status === "playing" ? "Pause" : "Play"}
          </button>
        </div>
      )}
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
      <h3>{title}</h3>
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
      <h2 ref={headingRef} tabIndex={-1}>
        {cd.title}
      </h2>
      {cd.kind === "project" ? (
        <>
          <p className="tower-summary">{cd.summary}</p>
          <p>{cd.description}</p>
          <Pills items={cd.technologies} label="Built with" />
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
