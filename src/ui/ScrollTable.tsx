import type { ReactNode } from "react";

interface ScrollTableProps {
  /** Name of the area, for screen readers. */
  label: string;
  children: ReactNode;
}

/** Around a table without link nor button: the keyboard reaches it, to scroll it on a small screen. */
export function ScrollTable({ label, children }: ScrollTableProps) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: a keyboard cannot scroll what never has the focus
    <section className="table-scroll" tabIndex={0} aria-label={label}>
      {children}
    </section>
  );
}
