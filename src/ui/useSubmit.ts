import { type FormEvent, useState } from "react";
import { useUnsaved } from "../app/useUnsaved";

interface Submission {
  onSubmit(event: FormEvent<HTMLFormElement>): Promise<void>;
  /** For the forms whose changes are worth a question before they are lost. */
  onChange(): void;
  /** Why the last attempt failed. */
  error?: Error;
  /** For aria-disabled: a button that is disabled while it works would lose the focus. */
  busy: boolean;
}

/** Runs the action of a form, one at a time, and keeps its failure. */
export function useSubmit(action: (form: HTMLFormElement) => Promise<void>): Submission {
  const [error, setError] = useState<Error>();
  const [busy, setBusy] = useState(false);

  const [changed, setChanged] = useState(false);
  useUnsaved(changed);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setError(undefined);
    try {
      await action(form);
      setChanged(false);
    } catch (failure) {
      setError(failure as Error);
    }
    setBusy(false);
  };
  return { onSubmit, onChange: () => setChanged(true), error, busy };
}
