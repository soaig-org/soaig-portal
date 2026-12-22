import { type FormEvent, useState } from "react";

interface Submission {
  onSubmit(event: FormEvent<HTMLFormElement>): Promise<void>;
  /** Why the last attempt failed. */
  error?: Error;
  busy: boolean;
}

/** Runs the action of a form, one at a time, and keeps its failure. */
export function useSubmit(action: (form: HTMLFormElement) => Promise<void>): Submission {
  const [error, setError] = useState<Error>();
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(undefined);
    try {
      await action(form);
    } catch (failure) {
      setError(failure as Error);
    }
    setBusy(false);
  };
  return { onSubmit, error, busy };
}
