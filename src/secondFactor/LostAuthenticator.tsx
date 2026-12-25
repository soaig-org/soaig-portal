import { useState } from "react";
import { useApi } from "../api/session";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { useToast } from "../ui/Toast";

/** For a person who lost their phone and their recovery codes. */
export function LostAuthenticator({ name, onRemoved }: { name: string; onRemoved(): void }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const [isAsking, setIsAsking] = useState(false);

  const remove = async () => {
    await api.removeAuthenticator(name);
    setIsAsking(false);
    notify(t("The application of {name} is removed.", { name }));
    onRemoved();
  };

  return (
    <section className="related">
      <h2>{t("Authenticator application")}</h2>
      <p className="summary">{t("Remove it if they lost their phone and their recovery codes.")}</p>
      <button type="button" className="button danger" onClick={() => setIsAsking(true)}>
        {t("Remove the application")}
      </button>
      {isAsking && (
        <DeleteDialog
          name={name}
          title={t("Remove the application of {name}?", { name })}
          action={t("Remove")}
          consequence={t(
            "Their sessions close. Their password is then enough to add another application: make sure that they are the one who asks.",
          )}
          onDelete={remove}
          onClose={() => setIsAsking(false)}
        />
      )}
    </section>
  );
}
