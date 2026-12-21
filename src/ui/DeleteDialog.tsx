import { useState } from "react";
import { useI18n } from "../i18n";
import { Dialog } from "./Dialog";
import { ErrorNotice } from "./Feedback";

interface DeleteDialogProps {
  name: string;
  /** What deleting changes for the traffic. */
  consequence: string;
  onDelete(): Promise<void>;
  onClose(): void;
}

/** Asks before deleting. onDelete closes the dialog by moving on; its failure is shown here. */
export function DeleteDialog({ name, consequence, onDelete, onClose }: DeleteDialogProps) {
  const { t } = useI18n();
  const [error, setError] = useState<Error>();
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    try {
      await onDelete();
    } catch (failure) {
      setError(failure as Error);
      setBusy(false);
    }
  };

  return (
    <Dialog title={t("Delete {name}?", { name })} onClose={onClose}>
      <p>{consequence}</p>
      {error && <ErrorNotice error={error} />}
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t("Cancel")}
        </button>
        <button type="button" className="button danger" disabled={busy} onClick={confirm}>
          {t("Delete")}
        </button>
      </div>
    </Dialog>
  );
}
