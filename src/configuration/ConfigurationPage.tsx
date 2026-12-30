import { useId, useMemo, useRef, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { ApiError } from "../api/client";
import { useApi } from "../api/session";
import type { Change } from "../api/types";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { useUnsaved } from "../app/useUnsaved";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { ActionBadge } from "../ui/ActionBadge";
import { CopyButton } from "../ui/CopyButton";
import { ErrorNotice, Loading, ReadOnlyNotice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useToast } from "../ui/Toast";
import { exportWorkspace } from "./declaration";
import { type PlacedProblem, parseText } from "./problems";
import { useCheck } from "./useCheck";
import { YamlEditor, type YamlEditorHandle } from "./YamlEditor";

/** The whole workspace as text: to export it, or to change many objects at once. */
export function ConfigurationPage({ workspace }: { workspace: string }) {
  const { t } = useI18n();
  const api = useApi();
  const { data: yaml, error, reload } = useResource(workspace, () => exportWorkspace(api, workspace));
  return (
    <>
      <PageHeader title={t("Configuration")}>
        <Link to={{ page: "compare", workspace }} className="button">
          {t("Compare")}
        </Link>
      </PageHeader>
      <p className="summary">
        {t("The whole workspace in one file, the same as with soaigctl. Keep it in Git, or edit it here.")}
      </p>
      {error && <ErrorNotice error={error} />}
      {yaml === undefined && !error && <Loading />}
      {yaml !== undefined && (
        <DeclarationEditor key={yaml} workspace={workspace} saved={yaml} onApplied={reload} />
      )}
    </>
  );
}

interface DeclarationEditorProps {
  workspace: string;
  saved: string;
  onApplied(): void;
}

function DeclarationEditor({ workspace, saved, onApplied }: DeclarationEditorProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const readOnly = !useAccount().mayEdit(workspace);
  const [yaml, setYaml] = useState(saved);
  // Only a text that was reviewed can be applied: any edit asks for a new review.
  const [changes, setChanges] = useState<Change[]>();
  const [failure, setFailure] = useState<Error>();
  const [busy, setBusy] = useState(false);
  const editor = useRef<YamlEditorHandle>(null);
  const statusId = useId();

  const edited = yaml !== saved;
  useUnsaved(edited);
  const text = useMemo(() => parseText(yaml), [yaml]);
  const listChanges = () => api.apply(workspace, yaml, { dryRun: true });
  const toCheck = edited && text.syntaxProblems.length === 0;
  const check = useCheck(yaml, toCheck, listChanges);
  const error = failure ?? (changes ? undefined : check?.error);
  const refused = error instanceof ApiError ? error.problems : [];
  const problems = edited ? [...text.syntaxProblems, ...refused.map(text.place)] : [];

  const edit = (next: string) => {
    setYaml(next);
    setChanges(undefined);
    setFailure(undefined);
  };
  const attempt = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setFailure(undefined);
    try {
      await action();
    } catch (reason) {
      setFailure(reason as Error);
    }
    setBusy(false);
  };
  const review = () => attempt(async () => setChanges(await listChanges()));
  const apply = () =>
    attempt(async () => {
      // Someone else may have changed the workspace since the review.
      const current = await listChanges();
      if (JSON.stringify(current) !== JSON.stringify(changes)) {
        setChanges(current);
        throw new Error("The workspace changed since your review. Here are the changes now.");
      }
      await api.apply(workspace, yaml, { dryRun: false });
      setChanges(undefined);
      refresh();
      notify(t("The configuration is applied. The gateways run it within seconds."));
      onApplied();
    });

  const status = () => {
    if (problems.length > 0) return t("Errors to fix: {count}", { count: problems.length });
    if (!toCheck || error) return "";
    return check ? t("No error found.") : t("Checking…");
  };

  return (
    <>
      {readOnly && <ReadOnlyNotice />}
      <div className="declaration terminal">
        <YamlEditor
          ref={editor}
          label={t("Declarative file")}
          value={yaml}
          readOnly={readOnly}
          describedBy={statusId}
          wrongLines={new Set(problems.flatMap(({ line }) => line ?? []))}
          onChange={edit}
        />
        <CopyButton text={yaml} />
        <div className="editor-status">
          <p id={statusId} role="status">
            {status()}
          </p>
          <ProblemList problems={problems} onOpen={(offset, line) => editor.current?.goTo(offset, line)} />
        </div>
      </div>
      <p className="hint">
        {t(
          "An object that you remove from a section is deleted. A section that you remove whole is left alone.",
        )}
      </p>
      {error && problems.length === 0 && <ErrorNotice error={error} />}
      {changes && <ChangeList changes={changes} />}
      {!readOnly && (
        <div className="form-footer">
          {changes && changes.length > 0 ? (
            <button type="button" className="button primary" aria-disabled={busy} onClick={apply}>
              {t("Apply these changes")}
            </button>
          ) : (
            <button
              type="button"
              className="button primary"
              aria-disabled={busy}
              disabled={!edited || problems.length > 0}
              onClick={review}
            >
              {t("Review the changes")}
            </button>
          )}
          {edited && (
            <button type="button" className="button" onClick={() => edit(saved)}>
              {t("Undo my edits")}
            </button>
          )}
        </div>
      )}
    </>
  );
}

interface ProblemListProps {
  problems: PlacedProblem[];
  onOpen(offset: number, line: number): void;
}

function ProblemList({ problems, onOpen }: ProblemListProps) {
  const { t, explain } = useI18n();
  if (problems.length === 0) return null;
  return (
    <ul aria-label={t("Errors")}>
      {problems.map(({ entity, path, message, line, offset }) => (
        <li key={`${offset} ${entity} ${path} ${message}`}>
          {line !== undefined && offset !== undefined && (
            <button type="button" className="link" onClick={() => onOpen(offset, line)}>
              {t("Line {line}", { line })}
            </button>
          )}
          {[entity, path].filter(Boolean).map((place) => (
            <code key={place}>{place}</code>
          ))}
          <span>{explain(message)}</span>
        </li>
      ))}
    </ul>
  );
}

function ChangeList({ changes }: { changes: Change[] }) {
  const { t } = useI18n();
  if (changes.length === 0) return <p>{t("This file changes nothing.")}</p>;
  return (
    <ul className="lines changes" aria-label={t("Changes")}>
      {changes.map(({ action, kind, name }) => (
        <li key={`${kind}/${name}`}>
          <code>
            {kind}/{name}
          </code>
          <ActionBadge action={action} />
        </li>
      ))}
    </ul>
  );
}
