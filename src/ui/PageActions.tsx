import { createContext, type ReactNode, type RefCallback, useContext, useMemo, useState } from "react";
import { createPortal } from "react-dom";

interface PageActionsPlace {
  place: HTMLElement | null;
  setPlace: RefCallback<HTMLElement>;
}

const PageActionsContext = createContext<PageActionsPlace>({ place: null, setPlace: () => {} });

export function PageActionsProvider({ children }: { children: ReactNode }) {
  const [place, setPlace] = useState<HTMLElement | null>(null);
  const value = useMemo(() => ({ place, setPlace }), [place]);
  return <PageActionsContext value={value}>{children}</PageActionsContext>;
}

/** Where the header of the page shows the actions that come from its content. */
export function PageActionsPlace() {
  return <div className="page-actions" ref={useContext(PageActionsContext).setPlace} />;
}

/** Shows an action in the header of the page, from the part of the page that knows what it needs. */
export function PageActions({ children }: { children: ReactNode }) {
  const { place } = useContext(PageActionsContext);
  return place && createPortal(children, place);
}
