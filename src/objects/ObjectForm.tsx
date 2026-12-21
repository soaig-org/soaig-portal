import { type FormEvent, useEffect, useMemo, useState } from "react";
import { ApiError } from "../api/client";
import type { JsonSchema, Kind, ObjectDocument } from "../api/types";
import { FormContext, type Reference } from "../forms/FormContext";
import { PropertyFields } from "../forms/SchemaField";
import { useI18n } from "../i18n";
import { ErrorNotice } from "../ui/Feedback";
import { CodePanel } from "./CodePanel";

interface ObjectFormProps {
  workspace: string;
  kind: Kind;
  schema: JsonSchema;
  references: Record<string, Reference>;
  initial: ObjectDocument;
  submitLabel: string;
  onSave(document: ObjectDocument): Promise<void>;
}

/** Edits an object next to its code. The Admin API checks it: its problems appear on the fields. */
export function ObjectForm({
  workspace,
  kind,
  schema,
  references,
  initial,
  submitLabel,
  onSave,
}: ObjectFormProps) {
  const { t } = useI18n();
  const [document, setDocument] = useState(initial);
  const [error, setError] = useState<Error>();
  const [busy, setBusy] = useState(false);

  useWarningBeforeLeaving(document !== initial);

  const problems = error instanceof ApiError ? error.problems : [];
  const form = useMemo(() => ({ problems, references }), [problems, references]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await onSave(document);
    } catch (failure) {
      setError(failure as Error);
    }
    setBusy(false);
  };

  return (
    <div className="editor">
      <form onSubmit={submit}>
        {error && <ErrorNotice error={error} />}
        <FormContext value={form}>
          <PropertyFields
            schema={schema}
            value={document}
            onChange={(next) => setDocument(next as ObjectDocument)}
            path=""
          />
        </FormContext>
        <div className="form-footer">
          <button type="submit" className="button primary" disabled={busy}>
            {t(submitLabel)}
          </button>
        </div>
      </form>
      <CodePanel workspace={workspace} kind={kind} document={document} />
    </div>
  );
}

/** Closing or reloading the tab asks first when something is not saved. */
function useWarningBeforeLeaving(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
}
