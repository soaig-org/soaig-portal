import { useEffect, useRef, useState } from "react";
import { ApiError } from "../api/client";
import { focusTitle } from "../app/useArrival";
import { useI18n } from "../i18n";
import { Dialog } from "./Dialog";
import { ErrorNotice, Notice } from "./Feedback";

interface DeleteDialogProps {
  name: string;
  /** "Delete" by default, translated. */
  action?: string;
  /** "Delete {name}?" by default, translated. */
  title?: string;
  /** What deleting changes for the traffic. */
  consequence: string;
  /** Shows the reasons of a refusal as they are: who uses it may be in another workspace. */
  saysWhy?: boolean;
  onDelete(): Promise<void>;
  onClose(): void;
}

/** Asks before deleting. onDelete closes the dialog by moving on; its failure is shown here. */
export function DeleteDialog(props: DeleteDialogProps) {
  const { name, action, title, consequence, saysWhy, onDelete, onClose } = props;
  const { t } = useI18n();
  const [error, setError] = useState<Error>();
  const [busy, setBusy] = useState(false);
  const isConfirmed = useRef(false);

  // The button that opened the dialog often goes away with what it deletes.
  useEffect(
    () => () => {
      if (isConfirmed.current) focusTitle();
    },
    [],
  );

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    isConfirmed.current = true;
    try {
      await onDelete();
    } catch (failure) {
      isConfirmed.current = false;
      setError(failure as Error);
      setBusy(false);
    }
  };

  return (
    <Dialog title={title ?? t("Delete {name}?", { name })} onClose={onClose}>
      <p>{consequence}</p>
      {error && (saysWhy ? <ErrorNotice error={error} /> : <Refusal name={name} error={error} />)}
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t("Cancel")}
        </button>
        <button type="button" className="button danger" aria-disabled={busy} onClick={confirm}>
          {action ?? t("Delete")}
        </button>
      </div>
    </Dialog>
  );
}

/** The Admin API reports the objects that would miss the one to delete: here, they are what keeps it. */
function Refusal({ name, error }: { name: string; error: Error }) {
  const { t } = useI18n();
  const users = error instanceof ApiError ? error.problems.flatMap(({ entity }) => entity ?? []) : [];
  if (users.length === 0) return <ErrorNotice error={error} />;
  return (
    <Notice tone="critical" title={t("{name} is still used by:", { name })}>
      <ul>
        {[...new Set(users)].map((user) => (
          <li key={user}>
            <code>{user}</code>
          </li>
        ))}
      </ul>
    </Notice>
  );
}
