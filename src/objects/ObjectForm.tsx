import { type FormEvent, useEffect, useMemo, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { ApiError } from "../api/client";
import type { JsonSchema, Kind, ObjectDocument } from "../api/types";
import { FormContext, type Reference } from "../forms/FormContext";
import { PropertyFields } from "../forms/SchemaField";
import { useI18n } from "../i18n";
import { ErrorNotice, ReadOnlyNotice } from "../ui/Feedback";
import { CodePanel } from "./CodePanel";
import { HostLimit } from "./HostLimit";

interface ObjectFormProps {
  workspace: string;
  kind: Kind;
  schema: JsonSchema;
  references: Record<string, Reference>;
  /** What the settings of a plugin may name. */
  entities?: Record<string, Reference>;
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
  entities,
  initial,
  submitLabel,
  onSave,
}: ObjectFormProps) {
  const { t } = useI18n();
  const readOnly = !useAccount().mayEdit(workspace);
  const [document, setDocument] = useState(initial);
  const [error, setError] = useState<Error>();
  const [busy, setBusy] = useState(false);

  useWarningBeforeLeaving(document !== initial);

  const form = useMemo(() => {
    return { problems: error instanceof ApiError ? error.problems : [], references, entities };
  }, [error, references, entities]);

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
        {readOnly && <ReadOnlyNotice />}
        {kind === "routes" && <HostLimit workspace={workspace} />}
        <fieldset className="fields" disabled={readOnly}>
          <FormContext value={form}>
            <PropertyFields
              schema={schema}
              value={document}
              onChange={(next) => setDocument(next as ObjectDocument)}
              path=""
            />
          </FormContext>
        </fieldset>
        {!readOnly && (
          <div className="form-footer">
            <button type="submit" className="button primary" disabled={busy}>
              {t(submitLabel)}
            </button>
          </div>
        )}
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
