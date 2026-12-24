import { useSyncExternalStore } from "react";

/** Tells whether going to an address loses changes that are not saved. */
export type Loses = (url: string) => boolean;

const guards = new Set<Loses>();
const listeners = new Set<() => void>();
/** The address of the page, to put it back when the browser already left it. */
let shown = "";
/** The move that waits for an answer. */
let pending: (() => void) | undefined;

export const currentUrl = () => location.pathname + location.search;

function setPending(move?: () => void) {
  pending = move;
  for (const listener of listeners) listener();
}

/** Protects changes until the returned function is called. */
export function protect(loses: Loses): () => void {
  shown = currentUrl();
  guards.add(loses);
  return () => {
    guards.delete(loses);
    // The page is gone, as when the session ends: nothing is left to ask about.
    if (guards.size === 0) setPending();
  };
}

/** Moves to an address at once, or once the person accepts to lose their changes. */
export function moveTo(url: string, move: () => void) {
  if (!asksBefore(url, move)) follow(move);
}

/** Moves without a question: the changes were just saved, or their object deleted. */
export function follow(move: () => void) {
  move();
  shown = currentUrl();
}

function asksBefore(url: string, move: () => void): boolean {
  const losing = [...guards].filter((loses) => loses(url));
  if (losing.length === 0) return false;
  setPending(() => {
    for (const loses of losing) guards.delete(loses);
    follow(move);
  });
  return true;
}

// The buttons of the browser move first, and tell after: the page takes its address back during the question.
window.addEventListener("popstate", () => {
  if (asksBefore(currentUrl(), () => history.back())) history.pushState(null, "", shown);
  else shown = currentUrl();
});

export interface Leaving {
  leave(): void;
  stay(): void;
}

/** The answers to give, while a move waits for one. */
export function useLeaving(): Leaving | undefined {
  const move = useSyncExternalStore(subscribe, () => pending);
  if (!move) return;
  const stay = () => setPending();
  return {
    stay,
    leave: () => {
      stay();
      move();
    },
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
