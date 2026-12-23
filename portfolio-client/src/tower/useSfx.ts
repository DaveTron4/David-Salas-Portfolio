import { useEffect, useRef } from "react";
import { sfx, wake } from "./sfx";

interface Room {
  out: ReadonlySet<number>;
  active: number | null;
  loaded: number | null;
  openJob: number | null;
}

/** Seconds from a change to the moment it is heard, matching the animations in CdItem and Lockers. */
const CASE_OPENS = 0.5;
const CASE_LANDS = 0.75;
const DISC_LANDS = 2;
const DOOR_SHUTS = 0.62;

/** Gives the room its sounds, from what changed in it. */
export function useSfx({ out, active, loaded, openJob }: Room, atTower: boolean, reducedMotion: boolean) {
  const before = useRef<Room>({ out, active, loaded, openJob });

  useEffect(() => {
    // Ahead of the click's own effects
    const events = ["click", "keydown", "touchend"];
    events.forEach((name) => window.addEventListener(name, wake, true));
    return () => events.forEach((name) => window.removeEventListener(name, wake, true));
  }, []);

  useEffect(() => {
    const was = before.current;
    before.current = { out, active, loaded, openJob };
    const after = (seconds: number) => (reducedMotion ? 0 : seconds);
    // The tower tidies itself up when it is out of sight, which shouldn't be heard
    if (atTower) {
      if ([...out].some((i) => !was.out.has(i))) sfx.trayOut();
      else if ([...was.out].some((i) => !out.has(i))) sfx.trayIn();
      if (active !== was.active) {
        if (active !== null) sfx.caseOpen(after(CASE_OPENS));
        else sfx.caseClose(after(CASE_LANDS));
      }
    }
    if (loaded !== was.loaded) {
      if (was.loaded !== null) sfx.discOut();
      if (loaded !== null) sfx.discIn(after(DISC_LANDS));
    }
    if (openJob !== was.openJob) {
      if (was.openJob !== null) sfx.lockerClose(after(DOOR_SHUTS));
      if (openJob !== null) sfx.lockerOpen();
    }
  }, [out, active, loaded, openJob, atTower, reducedMotion]);
}
