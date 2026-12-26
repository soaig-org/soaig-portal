import { useState } from "react";
import { useApi } from "../api/session";
import type { InstalledPlugin } from "../api/types";
import { useI18n } from "../i18n";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice } from "../ui/Feedback";
import { useSubmit } from "../ui/useSubmit";
import { SharingFields } from "./SharingFields";

interface ShareDialogProps {
  plugin: InstalledPlugin;
  onShared(): void;
  onClose(): void;
}

/** Changes the workspaces that may use a plugin sent as a file. */
export function ShareDialog({ plugin: { name, workspaces: current }, onShared, onClose }: ShareDialogProps) {
  const { t } = useI18n();
  const api = useApi();
  const [workspaces, setWorkspaces] = useState(current ?? null);
  const { onSubmit, error, busy } = useSubmit(async () => {
    await api.shareUploadedPlugin(name, workspaces);
    onShared();
  });
  return (
    <Dialog title={t("Workspaces of {name}", { name })} onClose={onClose}>
      <form className="install-form" onSubmit={onSubmit}>
        <SharingFields value={workspaces} onChange={setWorkspaces} />
        {error && <ErrorNotice error={error} />}
        <div className="actions">
          <button type="button" className="button" onClick={onClose}>
            {t("Cancel")}
          </button>
          <button type="submit" className="button primary" aria-disabled={busy}>
            {t("Save")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
