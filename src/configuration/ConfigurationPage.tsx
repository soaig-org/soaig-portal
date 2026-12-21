import { useState } from "react";
import { useApi } from "../api/session";
import type { Change } from "../api/types";
import { useResource } from "../api/useResource";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { Badge, type Tone } from "../ui/Badge";
import { CopyButton } from "../ui/CopyButton";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useToast } from "../ui/Toast";
import { exportWorkspace } from "./declaration";

/** The whole workspace as text: to export it, or to change many objects at once. */
export function ConfigurationPage({ workspace }: { workspace: string }) {
  const { t } = useI18n();
  const api = useApi();
  const { data: yaml, error, reload } = useResource(workspace, () => exportWorkspace(api, workspace));
  return (
    <>
      <PageHeader title={t("Configuration")} />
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
  const [yaml, setYaml] = useState(saved);
  // Only a text that was reviewed can be applied: any edit asks for a new review.
  const [changes, setChanges] = useState<Change[]>();
  const [error, setError] = useState<Error>();
  const [busy, setBusy] = useState(false);

  const attempt = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (failure) {
      setError(failure as Error);
    }
    setBusy(false);
  };
  const review = () => attempt(async () => setChanges(await api.apply(workspace, yaml, { dryRun: true })));
  const apply = () =>
    attempt(async () => {
      await api.apply(workspace, yaml, { dryRun: false });
      setChanges(undefined);
      refresh();
      notify(t("The configuration is applied. The gateways run it within seconds."));
      onApplied();
    });

  return (
    <>
      <div className="declaration terminal">
        <textarea
          aria-label={t("Declarative file")}
          spellCheck={false}
          value={yaml}
          onChange={(e) => {
            setYaml(e.target.value);
            setChanges(undefined);
          }}
        />
        <CopyButton text={yaml} />
      </div>
      <p className="hint">
        {t(
          "An object that you remove from a section is deleted. A section that you remove whole is left alone.",
        )}
      </p>
      {error && <ErrorNotice error={error} />}
      {changes && <ChangeList changes={changes} />}
      <div className="form-footer">
        {changes && changes.length > 0 ? (
          <button type="button" className="button primary" disabled={busy} onClick={apply}>
            {t("Apply these changes")}
          </button>
        ) : (
          <button type="button" className="button primary" disabled={busy || yaml === saved} onClick={review}>
            {t("Review the changes")}
          </button>
        )}
        {yaml !== saved && (
          <button
            type="button"
            className="button"
            onClick={() => {
              setYaml(saved);
              setChanges(undefined);
            }}
          >
            {t("Undo my edits")}
          </button>
        )}
      </div>
    </>
  );
}

const ACTIONS: Record<Change["action"], { label: string; tone: Tone }> = {
  create: { label: "Create", tone: "good" },
  update: { label: "Change", tone: "warning" },
  delete: { label: "Delete", tone: "critical" },
};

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
          <Badge tone={ACTIONS[action].tone}>{t(ACTIONS[action].label)}</Badge>
        </li>
      ))}
    </ul>
  );
}
