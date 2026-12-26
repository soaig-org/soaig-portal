import { type ReactNode, useEffect, useRef, useState } from "react";
import { ApiError, createAdminApi } from "../api/client";
import { useSession } from "../api/session";
import { useI18n } from "../i18n";
import { SignUp, takeCode } from "../signUp/SignUp";
import { ErrorNotice, Notice } from "../ui/Feedback";
import logo from "../ui/soaig-logo-dark.svg";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { ProviderButton } from "./ProviderButton";
import { useSingleSignOn } from "./useSingleSignOn";

export function SignInPage() {
  const { t } = useI18n();
  const [code, setCode] = useState(takeCode);
  const [asksToSignUp, setAsksToSignUp] = useState(code !== undefined);
  const { provider, invitation, error, begin, newcomer, forgetNewcomer } = useSingleSignOn();
  const signingUp = asksToSignUp || newcomer !== undefined;
  const title = signingUp ? t("Create an account") : t("Sign in");
  useEffect(() => {
    document.title = `${title} · Soaig`;
  }, [title]);

  const leaveSignUp = () => {
    setAsksToSignUp(false);
    setCode(undefined);
    forgetNewcomer();
  };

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
        <DoorTitle title={title} />
        {error && <ErrorNotice error={error} />}
        {signingUp ? (
          <SignUp code={code} newcomer={newcomer} invitation={invitation} provider={provider} begin={begin} />
        ) : (
          <SignIn provider={provider} begin={begin} />
        )}
        {signingUp && (
          <button type="button" className="link" onClick={leaveSignUp}>
            {t("I already have an account")}
          </button>
        )}
        {!signingUp && invitation && (
          <button type="button" className="link" onClick={() => setAsksToSignUp(true)}>
            {t("Create an account")}
          </button>
        )}
      </div>
    </main>
  );
}

/** For screen readers: the buttons already say it to the others. It takes the focus when the form changes. */
function DoorTitle({ title }: { title: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const shown = useRef(title);
  useEffect(() => {
    if (shown.current === title) return;
    shown.current = title;
    ref.current?.focus();
  }, [title]);
  return (
    <h2 ref={ref} className="visually-hidden" tabIndex={-1}>
      {title}
    </h2>
  );
}

interface SignInProps {
  provider?: string;
  begin(): void;
}

function SignIn({ provider, begin }: SignInProps) {
  const { t } = useI18n();
  const [withToken, setWithToken] = useState(false);
  const Form = withToken ? TokenForm : PasswordForm;
  return (
    <>
      {provider && (
        <>
          <ProviderButton label={t("Sign in with {provider}", { provider })} begin={begin} />
          <p className="or">{t("or")}</p>
        </>
      )}
      <Form />
      <button type="button" className="link" onClick={() => setWithToken(!withToken)}>
        {withToken ? t("Sign in with a password") : t("Sign in with the administrator token")}
      </button>
    </>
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
