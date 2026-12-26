import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { InstalledPlugin } from "../api/types";
import { useI18n } from "../i18n";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { useSubmit } from "../ui/useSubmit";
import { SharingFields } from "./SharingFields";

interface UploadDialogProps {
  /** Those that a file can replace. */
  uploaded: InstalledPlugin[];
  /** The plugin to replace. Without it, the file tells which one it is. */
  replaced?: string;
  onSent(plugin: InstalledPlugin): void;
  onClose(): void;
}

/** Sends the file of a plugin that nobody certified. */
export function UploadDialog({ uploaded, replaced, onSent, onClose }: UploadDialogProps) {
  const { t } = useI18n();
  const api = useApi();
  const fileId = useId();
  const { file, found, error: refusal, choose } = useChecked(replaced);
  const [workspaces, setWorkspaces] = useState<string[] | null>([]);
  const [isReviewed, setIsReviewed] = useState(false);
  // The one that is there keeps its workspaces.
  const previous = uploaded.find(({ name }) => name === found?.name);
  const { onSubmit, error, busy } = useSubmit(async () => {
    if (file) onSent(await api.uploadPlugin(file, previous ? {} : { workspaces }));
  });

  return (
    <Dialog title={replaced ? t("Replace {name}", { name: replaced }) : t("Send a plugin")} onClose={onClose}>
      <form className="install-form" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor={fileId}>{t("Package of the plugin")}</label>
          <input
            id={fileId}
            type="file"
            accept=".tar.gz,.tgz,application/gzip"
            aria-describedby={`${fileId}-help`}
            // The browser would not tell that the same file is chosen again, after a change in it.
            onClick={(e) => {
              e.currentTarget.value = "";
              choose();
            }}
            onChange={(e) => choose(e.target.files?.[0])}
          />
          <p id={`${fileId}-help`} className="hint" role="status">
            {found
              ? t("This file holds {name} {version}.", { name: found.name, version: found.version })
              : t("A .tar.gz archive, with one folder that has the name of the plugin.")}{" "}
            {previous && t("It replaces the version {version}.", { version: previous.version })}
          </p>
        </div>
        {refusal && <ErrorNotice error={refusal} />}
        <Notice tone="warning" title={t("This plugin is not certified.")}>
          {t(
            "Nobody checked nor signed its code, which sees all the traffic of the gateways. Only send code that you have read.",
          )}
        </Notice>
        {!replaced && !previous && <SharingFields value={workspaces} onChange={setWorkspaces} />}
        <label className="check">
          <input type="checkbox" checked={isReviewed} onChange={(e) => setIsReviewed(e.target.checked)} />
          {t("I have read this code, and I take responsibility for it")}
        </label>
        {error && <ErrorNotice error={error} />}
        <div className="actions">
          <button type="button" className="button" onClick={onClose}>
            {t("Cancel")}
          </button>
          <button
            type="submit"
            className="button primary"
            aria-disabled={busy}
            disabled={!found || !isReviewed}
          >
            {t("Send")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

interface Checked {
  file?: File;
  /** What the control plane reads in the file. */
  found?: InstalledPlugin;
  error?: Error;
}

/** Asks the control plane what a file holds, before anything is installed. */
function useChecked(replaced?: string) {
  const { t } = useI18n();
  const api = useApi();
  const [state, setState] = useState<Checked>({});

  const check = async (file: File): Promise<Checked> => {
    try {
      const found = await api.uploadPlugin(file, { dryRun: true });
      if (!replaced || found.name === replaced) return { file, found };
      const names = { found: found.name, name: replaced };
      return { file, error: new Error(t("This file holds the plugin {found}, not {name}.", names)) };
    } catch (error) {
      return { file, error: error as Error };
    }
  };
  const choose = async (file?: File) => {
    setState({ file });
    if (!file) return;
    const checked = await check(file);
    // Another file may be chosen in the meantime.
    setState((current) => (current.file === file ? checked : current));
  };
  return { ...state, choose };
}
