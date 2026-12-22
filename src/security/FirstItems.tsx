import { type ReactNode, useState } from "react";
import { useI18n } from "../i18n";

const SHOWN = 10;

interface FirstItemsProps<T> {
  items: T[];
  children(shown: T[]): ReactNode;
}

/** Shows the start of a long list, then all of it on demand. */
export function FirstItems<T>({ items, children }: FirstItemsProps<T>) {
  const { t } = useI18n();
  const [complete, setComplete] = useState(false);
  if (items.length === 0) return null;
  const hidden = complete ? 0 : items.length - SHOWN;
  return (
    <section className="first-items">
      {children(hidden > 0 ? items.slice(0, SHOWN) : items)}
      {hidden > 0 && (
        <button type="button" className="button small" onClick={() => setComplete(true)}>
          {t("{count} more", { count: hidden })}
        </button>
      )}
    </section>
  );
}
