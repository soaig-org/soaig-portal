import { useI18n } from "../i18n";
import { CopyButton } from "../ui/CopyButton";
import { Dialog } from "../ui/Dialog";

/** Shows a generated API key, once. */
export function SecretDialog({ secret, onClose }: { secret: string; onClose(): void }) {
  const { t } = useI18n();
  return (
    <Dialog title={t("Copy this key now")} onClose={onClose}>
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
