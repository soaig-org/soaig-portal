import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { ApiError } from "../api/client";
import type { JsonSchema, Kind, ObjectDocument } from "../api/types";
import { useUnsaved } from "../app/useUnsaved";
import { FormContext, type Reference } from "../forms/FormContext";
import { PropertyFields } from "../forms/SchemaField";
import { useI18n } from "../i18n";
import { ErrorNotice, ReadOnlyNotice } from "../ui/Feedback";
import { CodeButton } from "./CodeButton";
import { HostLimit } from "./HostLimit";

interface ObjectFormProps {
  workspace: string;
  kind: Kind;
  schema: JsonSchema;
  references: Record<string, Reference>;
  /** What the settings of a plugin may name. */
  entities?: Record<string, Reference>;
  /** What applies to the fields that the document leaves empty. */
  inheritedBy?(document: ObjectDocument): Record<string, unknown>;
  initial: ObjectDocument;
  submitLabel: string;
  /** Whether the form starts again after it was saved: its button takes back the focus. */
  isSaved?: boolean;
  /** Whether another tab of the page hides the form. */
  isHidden?: boolean;
  onSave(document: ObjectDocument): Promise<void>;
}

/** Edits an object, and shows its code. The Admin API checks it: its problems appear on the fields. */
export function ObjectForm({
  workspace,
  kind,
  schema,
  references,
  entities,
  inheritedBy,
  initial,
  submitLabel,
  isSaved,
  isHidden = false,
  onSave,
}: ObjectFormProps) {
  const { t } = useI18n();
  const readOnly = !useAccount().mayEdit(workspace);
  const [document, setDocument] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<Error>();
  const [busy, setBusy] = useState(false);

  const element = useRef<HTMLFormElement>(null);
  const notice = useRef<HTMLDivElement>(null);

  useUnsaved(document !== saved);

  // The button is at the end of a long form: without this, what refuses it would be out of sight.
  useEffect(() => {
    if (!error) return;
    const toFix = element.current?.querySelector<HTMLElement>("[aria-invalid=true]") ?? notice.current;
    toFix?.focus();
  }, [error]);

  const form = useMemo(() => {
    const problems = error instanceof ApiError ? error.problems : [];
    return { problems, references, entities, inherited: inheritedBy?.(document) };
  }, [error, references, entities, inheritedBy, document]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await onSave(document);
      setSaved(document);
    } catch (failure) {
      setError(failure as Error);
    }
    setBusy(false);
  };

  return (
    <div className="editor">
      <form ref={element} onSubmit={submit}>
        {error && (
          <div ref={notice} tabIndex={-1}>
            <ErrorNotice error={error} />
          </div>
        )}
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
            {/* biome-ignore lint/a11y/noAutofocus: the focus was already there, on the button of the previous form */}
            <button type="submit" className="button primary" aria-disabled={busy} autoFocus={isSaved}>
              {t(submitLabel)}
            </button>
          </div>
        )}
      </form>
      {!isHidden && <CodeButton workspace={workspace} kind={kind} document={document} />}
    </div>
  );
}
