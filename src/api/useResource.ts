import { useCallback, useEffect, useEffectEvent, useState } from "react";

export interface Resource<T> {
  data?: T;
  error?: Error;
  reload(): void;
}

/** Loads something when the component appears, when key changes and on reload. */
export function useResource<T>(key: string, load: () => Promise<T>): Resource<T> {
  const [state, setState] = useState<{ key: string; data?: T; error?: Error }>({ key });
  const [attempt, setAttempt] = useState(0);
  const start = useEffectEvent(load);

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt only triggers a reload
  useEffect(() => {
    let current = true;
    start().then(
      (data) => current && setState({ key, data }),
      (error: Error) => current && setState({ key, error }),
    );
    return () => {
      current = false;
    };
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  // The answer to another key is not shown while the new one loads.
  return state.key === key ? { data: state.data, error: state.error, reload } : { reload };
}
