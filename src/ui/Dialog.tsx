import { type MouseEvent, type ReactNode, useId, useLayoutEffect, useRef } from "react";

interface DialogProps {
  title: string;
  /** Without frame nor visible title, for a content that has its own. */
  isBare?: boolean;
  onClose(): void;
  /** Whether a click beside the window closes it. Not for what cannot be shown again. */
  closesOutside?: boolean;
  children: ReactNode;
}

/** The backdrop belongs to the dialog element: only the position of the pointer tells them apart. */
function isOutside({ currentTarget, clientX, clientY }: MouseEvent<HTMLDialogElement>): boolean {
  const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
  return clientX < left || clientX > right || clientY < top || clientY > bottom;
}

/** A modal window. The browser keeps the focus inside, and closes it with Escape. */
export function Dialog({ title, isBare = false, onClose, closesOutside = true, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Selecting a text may end beside the window: the press counts too, not only the release.
  const pressedOutside = useRef(false);

  // Closed while it is still in the page: the browser gives the focus back to what opened it.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the browser closes it with Escape
    <dialog
      ref={ref}
      className={isBare ? "bare" : undefined}
      aria-label={isBare ? title : undefined}
      aria-labelledby={isBare ? undefined : titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        pressedOutside.current = isOutside(event);
      }}
      onClick={(event) => {
        if (closesOutside && pressedOutside.current && isOutside(event)) onClose();
      }}
    >
      {!isBare && <h2 id={titleId}>{title}</h2>}
      {children}
    </dialog>
  );
}
