import { useCallback, useEffect, useRef, useState } from "react";
import { follow, unfollow } from "./sound";
import { findSong, type Song } from "./songs";

export type MusicStatus = "idle" | "loading" | "playing" | "paused" | "error";

const VOLUME = 0.6;
const SILENCE =
  "data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

/** Plays one song preview at a time. */
export function useMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  /** Raised on every start and stop, so answers for an earlier song are dropped. */
  const request = useRef(0);
  /** False while the element holds the silent clip instead of a song. */
  const hasSong = useRef(false);
  const [status, setStatus] = useState<MusicStatus>("idle");
  const [seconds, setSeconds] = useState(0);
  const [song, setSong] = useState<Song | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audio.volume = VOLUME;
    audioRef.current = audio;
    const ifSong = (run: () => void) => () => {
      if (hasSong.current) run();
    };
    const listeners = {
      playing: ifSong(() => setStatus("playing")),
      waiting: ifSong(() => setStatus("loading")),
      pause: ifSong(() => setStatus("paused")),
      ended: ifSong(() => {
        audio.currentTime = 0;
        setStatus("paused");
      }),
      timeupdate: ifSong(() => setSeconds(Math.floor(audio.currentTime))),
      error: ifSong(() => setStatus("error")),
    };
    Object.entries(listeners).forEach(([name, run]) => audio.addEventListener(name, run));
    return () => {
      // A counter, not a DOM node: this cancels a lookup still in flight.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      request.current++;
      hasSong.current = false;
      Object.entries(listeners).forEach(([name, run]) => audio.removeEventListener(name, run));
      audio.pause();
      audio.removeAttribute("src");
    };
  }, []);

  const clear = useCallback(() => {
    request.current++;
    hasSong.current = false;
    audioRef.current?.pause();
    unfollow();
    setSong(null);
    setSeconds(0);
    setStatus("idle");
  }, []);

  /**
   * Call directly from a click. Safari only lets an element play later, without a
   * click, once it has played during one. The song itself starts after the disc lands.
   */
  const prepare = useCallback(() => {
    clear();
    const audio = audioRef.current!;
    audio.src = SILENCE;
    audio.play().catch(() => {});
    setStatus("loading");
  }, [clear]);

  const play = useCallback(async () => {
    try {
      await audioRef.current!.play();
    } catch (error) {
      // Blocked by the browser: leave it paused, so the play button can start it.
      if (error instanceof DOMException && error.name === "NotAllowedError") setStatus("paused");
      else if (!(error instanceof DOMException && error.name === "AbortError")) setStatus("error");
    }
  }, []);

  const start = useCallback(
    async (appleId: number) => {
      const mine = ++request.current;
      setStatus("loading");
      const found = await findSong(appleId).catch(() => null);
      if (mine !== request.current) return;
      if (!found) return setStatus("error");
      setSong(found);
      const audio = audioRef.current!;
      audio.src = found.previewUrl;
      follow(found.previewUrl, () => audio.currentTime);
      hasSong.current = true;
      await play();
    },
    [play],
  );

  const toggle = useCallback(() => {
    if (!hasSong.current) return;
    if (audioRef.current!.paused) play();
    else audioRef.current!.pause();
  }, [play]);

  const stop = useCallback(() => {
    if (!hasSong.current) return;
    audioRef.current!.pause();
    audioRef.current!.currentTime = 0;
    setSeconds(0);
  }, []);

  return { status, seconds, song, prepare, start, toggle, stop, clear };
}
