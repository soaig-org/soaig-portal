import { type ReactNode, useEffect, useState } from "react";
import { ApiError, createAdminApi } from "../api/client";
import { useSession } from "../api/session";
import { useI18n } from "../i18n";
import { ErrorNotice, Notice } from "../ui/Feedback";
import logo from "../ui/soaig-logo-dark.svg";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { useSingleSignOn } from "./useSingleSignOn";

export function SignInPage() {
  const { t } = useI18n();
  const [withToken, setWithToken] = useState(false);
  const Form = withToken ? TokenForm : PasswordForm;
  const { provider, error, begin } = useSingleSignOn();
  useEffect(() => {
    document.title = `${t("Sign in")} · Soaig`;
  }, [t]);

  return (
    <main className="sign-in lights">
      <div className="welcome">
        <p className="brand-name">
          <img src={logo} alt="" /> Soaig
        </p>
        <h1>
          {t("All your APIs.")} <span className="glow">{t("One door.")}</span>
        </h1>
        <p>{t("Sign in to run your gateways: routes, plugins, consumers, and the traffic as it happens.")}</p>
      </div>
      <div className="door">
        {error && <ErrorNotice error={error} />}
        {provider && (
          <>
            <button type="button" className="button primary" onClick={begin}>
              {t("Sign in with {provider}", { provider })}
            </button>
            <p className="or">{t("or")}</p>
          </>
        )}
        <Form />
        <button type="button" className="link" onClick={() => setWithToken(!withToken)}>
          {withToken ? t("Sign in with a password") : t("Sign in with the administrator token")}
        </button>
      </div>
    </main>
  );
}

function PasswordForm() {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  return (
    <SignInForm open={async () => (await createAdminApi().openSession(name.trim(), password)).token}>
      <TextField
        label={t("Username or email")}
        autoComplete="username"
        required
        value={name}
        onChange={setName}
      />
      <TextField
        label={t("Password")}
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={setPassword}
      />
    </SignInForm>
  );
}

function TokenForm() {
  const { t } = useI18n();
  const [token, setToken] = useState("");

  const check = async () => {
    const candidate = token.trim();
    try {
      await createAdminApi(candidate).me();
    } catch (failure) {
      const refused = failure instanceof ApiError && failure.status === 401;
      throw refused ? new Error("This token is not the one of the control plane.") : failure;
    }
    return candidate;
  };

  return (
    <SignInForm open={check}>
      <TextField
        label={t("Administrator token")}
        type="password"
        autoComplete="off"
        required
        value={token}
        onChange={setToken}
        help={t("The value of SOAIG_ADMIN_TOKEN on the control plane, to create the first users.")}
      />
    </SignInForm>
  );
}

interface SignInFormProps {
  /** Returns the token of the session. */
  open(): Promise<string>;
  children: ReactNode;
}

function SignInForm({ open, children }: SignInFormProps) {
  const { t } = useI18n();
  const { signIn, expired } = useSession();
  const { onSubmit, error, busy } = useSubmit(async () => signIn(await open()));
  return (
    <form onSubmit={onSubmit}>
      {expired && !error && <Notice tone="warning">{t("The session has ended. Sign in again.")}</Notice>}
      {error && <ErrorNotice error={error} />}
      {children}
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Sign in")}
      </button>
    </form>
  );
}
