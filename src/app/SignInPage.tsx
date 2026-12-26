import { type ReactNode, useEffect, useRef, useState } from "react";
import { ApiError, createAdminApi } from "../api/client";
import { useSession } from "../api/session";
import { useI18n } from "../i18n";
import { SignUp, takeCode } from "../signUp/SignUp";
import { ErrorNotice, Notice } from "../ui/Feedback";
import logo from "../ui/soaig-logo-dark.svg";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { AdministratorForm, FirstAdministratorHint } from "./AdministratorForm";
import { ProviderButton } from "./ProviderButton";
import { useDoorTitle } from "./useDoorTitle";
import { type SingleSignOn, useSingleSignOn } from "./useSingleSignOn";

export function SignInPage() {
  const { t } = useI18n();
  const adminCode = useAdminCode();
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
      <div className="door">{adminCode ? <AdministratorForm code={adminCode} /> : <Entrance />}</div>
    </main>
  );
}

/** For those who have an account, or who create theirs. */
function Entrance() {
  const { t } = useI18n();
  const [code, setCode] = useState(() => takeCode("sign-up"));
  const [asksToSignUp, setAsksToSignUp] = useState(code !== undefined);
  const methods = useSingleSignOn();
  const { provider, invitation, error, begin, newcomer, forgetNewcomer } = methods;
  const signingUp = asksToSignUp || newcomer !== undefined;

  const leaveSignUp = () => {
    setAsksToSignUp(false);
    setCode(undefined);
    forgetNewcomer();
  };

  return (
    <>
      <DoorTitle title={signingUp ? t("Create an account") : t("Sign in")} />
      {error && <ErrorNotice error={error} />}
      {signingUp ? (
        <SignUp code={code} newcomer={newcomer} invitation={invitation} provider={provider} begin={begin} />
      ) : (
        <SignIn {...methods} />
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
    </>
  );
}

/** For screen readers: the buttons already say it to the others. It takes the focus when the form changes. */
function DoorTitle({ title }: { title: string }) {
  useDoorTitle(title);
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

/** The link may open in a tab that already shows this page: only the fragment changes then. */
function useAdminCode(): string | undefined {
  const [code, setCode] = useState(() => takeCode("admin-link"));
  useEffect(() => {
    const read = () => setCode((previous) => takeCode("admin-link") ?? previous);
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  return code;
}

type SignInProps = Pick<SingleSignOn, "provider" | "begin" | "hasAdminToken" | "needsAdministrator">;

function SignIn({ provider, begin, hasAdminToken, needsAdministrator }: SignInProps) {
  const { t } = useI18n();
  const [withToken, setWithToken] = useState(false);
  const WithoutToken = needsAdministrator ? FirstAdministratorHint : PasswordForm;
  return (
    <>
      {provider && (
        <>
          <ProviderButton label={t("Sign in with {provider}", { provider })} begin={begin} />
          <p className="or">{t("or")}</p>
        </>
      )}
      {withToken ? <TokenForm /> : <WithoutToken />}
      {hasAdminToken && (
        <button type="button" className="link" onClick={() => setWithToken(!withToken)}>
          {withToken ? t("Sign in without the token") : t("Sign in with the administrator token")}
        </button>
      )}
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
