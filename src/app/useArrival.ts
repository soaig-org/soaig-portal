import { useEffect, useRef } from "react";

/**
 * Moves the focus to the title of each new page, as a browser does between two documents: a screen reader
 * says where the link led, and the keyboard goes on from there. A list that changes the page keeps the focus.
 */
export function useArrival(page: string) {
  const previous = useRef(page);
  useEffect(() => {
    if (previous.current === page) return;
    previous.current = page;
    if (document.activeElement instanceof HTMLSelectElement) return;
    focusTitle();
  }, [page]);
}

/** Moves the focus to the title of the page. Also for what removes the button that has it, such as a deletion. */
export function focusTitle() {
  const title = document.querySelector<HTMLElement>("main h1") ?? document.querySelector("main");
  title?.focus({ preventScroll: true });
}
