import { useState } from "react";
import { createAdminApi } from "../api/client";
import { useSession } from "../api/session";
import { useI18n } from "../i18n";
import { focus } from "../signUp/SignUp";
import { CopyButton } from "../ui/CopyButton";
import { ErrorNotice } from "../ui/Feedback";
import { NewPasswordField } from "../ui/NewPasswordField";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { useDoorTitle } from "./useDoorTitle";

/** Chooses the name and the password of an administrator, with the code of a link of the control plane. */
export function AdministratorForm({ code }: { code: string }) {
  const { t } = useI18n();
  const { signIn } = useSession();
  const title = t("Choose your name and your password");
  useDoorTitle(title);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const { onSubmit, error, busy } = useSubmit(async () => {
    if (repeated !== password) throw new Error("The two passwords are different.");
    await signIn((await createAdminApi().useAdminLink({ code, name: name.trim(), password })).token);
  });

  return (
    <form onSubmit={onSubmit}>
      <h2 ref={focus} className="answer" tabIndex={-1}>
        {title}
      </h2>
      {error && <ErrorNotice error={error} />}
      <TextField
        label={t("Name")}
        autoComplete="username"
        autoCapitalize="none"
        required
        value={name}
        onChange={setName}
        help={t("If this account exists, it gets this password and becomes an administrator.")}
      />
      <NewPasswordField
        label={t("Password")}
        forAdministrator
        required
        value={password}
        onChange={setPassword}
      />
      <TextField
        label={t("The same password again")}
        type="password"
        autoComplete="new-password"
        required
        value={repeated}
        onChange={setRepeated}
      />
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Continue")}
      </button>
    </form>
  );
}

const COMMAND = "docker compose exec control-plane soaig-control-plane admin-link";

/** Only someone with access to the machine can create the first administrator. */
export function FirstAdministratorHint() {
  const { t } = useI18n();
  return (
    <section>
      <h2>{t("Create the first administrator")}</h2>
      <p>{t("Nobody has an account yet. Run this command on the machine of the control plane:")}</p>
      <p className="secret">
        <code>{COMMAND}</code>
        <CopyButton text={COMMAND} />
      </p>
      <p>{t("Then open the link that it writes. It works once, for an hour.")}</p>
    </section>
  );
}
