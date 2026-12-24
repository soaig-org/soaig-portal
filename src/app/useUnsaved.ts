import { useEffect } from "react";
import { currentUrl, protect } from "./leaving";
import { pageOf, parseRoute } from "./router";

/** Asks before the changes of a form are lost: another page, the back button, or a closed tab. */
export function useUnsaved(changed: boolean) {
  useEffect(() => {
    if (!changed) return;
    const url = currentUrl();
    const route = parseRoute(url);
    // The first tab of a page stays behind the others with its changes.
    const isFirstTab = !("tab" in route || "plugin" in route);
    const page = pageOf(route);
    const release = protect((next) => next !== url && !(isFirstTab && pageOf(parseRoute(next)) === page));
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      release();
      window.removeEventListener("beforeunload", warn);
    };
  }, [changed]);
}
