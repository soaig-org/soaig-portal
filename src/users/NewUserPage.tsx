import { useState } from "react";
import { useApi } from "../api/session";
import type { Rights } from "../api/types";
import { navigate } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice } from "../ui/Feedback";
import { NewPasswordField } from "../ui/NewPasswordField";
import { PageHeader } from "../ui/PageHeader";
import { TextField } from "../ui/TextField";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";
import { RightsFields } from "./RightsFields";

export function NewUserPage() {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [rights, setRights] = useState<Rights>({ administrator: false, roles: {} });

  const { onSubmit, error, busy } = useSubmit(async () => {
    await api.createUser(name, password, rights);
    notify(t("{name} is created. Give them their password: they can change it.", { name }));
    navigate({ page: "users" }, { replace: true });
  });

  return (
    <>
      <PageHeader title={t("New user")} parent={{ label: t("Users"), to: { page: "users" } }} />
      <form className="small-form" onSubmit={onSubmit}>
        {error && <ErrorNotice error={error} />}
        <TextField label={t("Name")} autoComplete="off" required value={name} onChange={setName} />
        <NewPasswordField label={t("Password")} required value={password} onChange={setPassword} />
        <RightsFields rights={rights} onChange={setRights} />
        <button type="submit" className="button primary" disabled={busy}>
          {t("Create")}
        </button>
      </form>
    </>
  );
}
