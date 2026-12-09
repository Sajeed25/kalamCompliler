import { useSyncExternalStore } from "react";
import { safeGet, safeSet } from "./storage";

/** The welcome tour: shown once on the first visit, and again from Settings. */
const KEY = "kalam:tourDone";
let open = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function startTour(): void {
  open = true;
  emit();
}

export function finishTour(): void {
  open = false;
  safeSet(KEY, "1");
  emit();
}

/** First visit (and not an automated test browser): open the tour. */
export function maybeStartTour(): void {
  if (!safeGet(KEY) && !navigator.webdriver) startTour();
}

export function useTourOpen(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => open,
  );
}
