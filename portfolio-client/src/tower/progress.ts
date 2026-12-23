import { useSyncExternalStore } from "react";

/* How much of the page has loaded, from 0 to 1. The code comes first, then the files, then the first picture of the room. */

export const CODE_SHARE = 0.2;
export const FILES_SHARE = 0.65;

let reached = 0;
const listeners = new Set<() => void>();

/** Never goes back, even when more files turn up to load. */
export function reach(amount: number) {
  if (amount <= reached) return;
  reached = amount;
  listeners.forEach((run) => run());
}

const subscribe = (run: () => void) => {
  listeners.add(run);
  return () => void listeners.delete(run);
};

export const useProgress = () => useSyncExternalStore(subscribe, () => reached);
