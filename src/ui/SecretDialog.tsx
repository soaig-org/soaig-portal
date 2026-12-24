import type { ReactNode } from "react";
import { useI18n } from "../i18n";
import { CopyButton } from "./CopyButton";
import { Dialog } from "./Dialog";

interface SecretDialogProps {
  title: string;
  secret: string;
  onClose(): void;
  /** How to use it. */
  children?: ReactNode;
}

/** Shows a generated secret, once. */
export function SecretDialog({ title, secret, onClose, children }: SecretDialogProps) {
  const { t } = useI18n();
  return (
    <Dialog title={title} onClose={onClose} closesOutside={false}>
      <p>{t("Soaig only keeps a hash of it: nobody will be able to read it again.")}</p>
      <p className="secret">
        <code>{secret}</code>
        <CopyButton text={secret} />
      </p>
      {children}
      <div className="actions">
        <button type="button" className="button primary" onClick={onClose}>
          {t("I have copied it")}
        </button>
      </div>
    </Dialog>
  );
}
