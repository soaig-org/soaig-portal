import { type ReactNode, useState } from "react";
import { useI18n } from "../i18n";

interface FirstItemsProps<T> {
  items: T[];
  /** How many are shown at first. */
  count?: number;
  children(shown: T[]): ReactNode;
}

/** Shows the start of a long list, then all of it on demand. */
export function FirstItems<T>({ items, count = 5, children }: FirstItemsProps<T>) {
  const { t } = useI18n();
  const [complete, setComplete] = useState(false);
  if (items.length === 0) return null;
  const hidden = complete ? 0 : items.length - count;
  return (
    <section className="first-items">
      {children(hidden > 0 ? items.slice(0, count) : items)}
      {hidden > 0 && (
        <button type="button" className="button small" onClick={() => setComplete(true)}>
          {t("{count} more", { count: hidden })}
        </button>
      )}
    </section>
  );
}
