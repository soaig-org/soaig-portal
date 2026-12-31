import { useState } from "react";
import { useApi } from "../api/session";
import { useI18n } from "../i18n";
import { ErrorNotice } from "../ui/Feedback";
import { NewPasswordField } from "../ui/NewPasswordField";
import { TextField } from "../ui/TextField";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";
import { useAccount } from "./AccountProvider";

export function PasswordForm() {
  const { t } = useI18n();
  const api = useApi();
  const { administrator } = useAccount();
  const notify = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");

  const { onSubmit, error, busy } = useSubmit(async () => {
    await api.changePassword(current, next);
    setCurrent("");
    setNext("");
    notify(t("Your password is changed. Your other sessions are closed."));
  });

  return (
    <section className="related">
      <h2>{t("Password")}</h2>
      <form className="small-form" onSubmit={onSubmit}>
        {error && <ErrorNotice error={error} />}
        <TextField
          label={t("Current password")}
          type="password"
          autoComplete="current-password"
          required
          value={current}
          onChange={setCurrent}
        />
        <NewPasswordField
          label={t("New password")}
          forAdministrator={administrator}
          required
          value={next}
          onChange={setNext}
        />
        <button type="submit" className="button" aria-disabled={busy}>
          {t("Change my password")}
        </button>
      </form>
    </section>
  );
}
