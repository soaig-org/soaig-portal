import { useEffect, useEffectEvent, useState } from "react";

/** Long enough to not check each letter of a word. */
export const CHECK_DELAY = 800;

interface Check {
  text: string;
  error?: Error;
}

/** Checks a text once its author stops typing. Returns nothing until the answer for this very text. */
export function useCheck(text: string, enabled: boolean, check: () => Promise<unknown>): Check | undefined {
  const [last, setLast] = useState<Check>();
  const start = useEffectEvent(check);

  useEffect(() => {
    if (!enabled) return;
    let current = true;
    const timer = setTimeout(() => {
      start().then(
        () => current && setLast({ text }),
        (error: Error) => current && setLast({ text, error }),
      );
    }, CHECK_DELAY);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text, enabled]);

  return enabled && last?.text === text ? last : undefined;
}
