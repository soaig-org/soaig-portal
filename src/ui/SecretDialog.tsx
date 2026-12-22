import { useI18n } from "../i18n";
import { CopyButton } from "./CopyButton";
import { Dialog } from "./Dialog";

interface SecretDialogProps {
  title: string;
  secret: string;
  onClose(): void;
}

/** Shows a generated secret, once. */
export function SecretDialog({ title, secret, onClose }: SecretDialogProps) {
  const { t } = useI18n();
  return (
    <Dialog title={title} onClose={onClose} closesOutside={false}>
      <p>{t("Soaig only keeps a hash of it: nobody will be able to read it again.")}</p>
      <p className="secret">
        <code>{secret}</code>
        <CopyButton text={secret} />
      </p>
      <div className="actions">
        <button type="button" className="button primary" onClick={onClose}>
          {t("I have copied it")}
        </button>
      </div>
    </Dialog>
  );
}
