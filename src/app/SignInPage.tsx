import { type ReactNode, useEffect, useRef, useState } from "react";
import { ApiError, bearer, createAdminApi } from "../api/client";
import { useSession } from "../api/session";
import type { Challenge, SignInAnswer } from "../api/types";
import { useI18n } from "../i18n";
import { SecondFactorStep } from "../secondFactor/SecondFactorStep";
import { SignUp, takeCode } from "../signUp/SignUp";
import { ErrorNotice, Notice } from "../ui/Feedback";
import logo from "../ui/soaig-logo-dark.svg";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { AdministratorForm, FirstAdministratorHint } from "./AdministratorForm";
import { ClearWarning, OnlyInHttps } from "./ClearWarning";
import { ProviderButton } from "./ProviderButton";
import { useDoorTitle } from "./useDoorTitle";
import { type SingleSignOn, useSingleSignOn } from "./useSingleSignOn";

export function SignInPage() {
  const { t } = useI18n();
  const adminCode = useAdminCode();
  const methods = useSingleSignOn();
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
        <ClearWarning />
        <OnlyInHttps required={methods.isHttpsOnly}>
          {adminCode ? <AdministratorForm code={adminCode} /> : <Entrance methods={methods} />}
        </OnlyInHttps>
      </div>
    </main>
  );
}

/** For those who have an account, or who create theirs. */
function Entrance({ methods }: { methods: SingleSignOn }) {
  const { t } = useI18n();
  const { signIn } = useSession();
  const [challenge, setChallenge] = useState<Challenge>();
  useFocusOnRestart(challenge);
  const [code, setCode] = useState(() => takeCode("sign-up"));
  const [asksToSignUp, setAsksToSignUp] = useState(code !== undefined);
  const { provider, invitation, error, begin, newcomer, forgetNewcomer } = methods;
  const signingUp = asksToSignUp || newcomer !== undefined;

  const leaveSignUp = () => {
    setAsksToSignUp(false);
    setCode(undefined);
    forgetNewcomer();
  };

  const enter = (answer: SignInAnswer) => {
    if ("token" in answer) return signIn(answer.token);
    // An account that was just created exists: starting again is signing in.
    leaveSignUp();
    setChallenge(answer);
  };

  if (challenge) return <SecondFactorStep challenge={challenge} onRestart={() => setChallenge(undefined)} />;
  return (
    <>
      <DoorTitle title={signingUp ? t("Create an account") : t("Sign in")} />
      {error && <ErrorNotice error={error} />}
      {signingUp ? (
        <SignUp
          code={code}
          newcomer={newcomer}
          invitation={invitation}
          provider={provider}
          begin={begin}
          onAnswer={enter}
        />
      ) : (
        <SignIn {...methods} onAnswer={enter} />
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

/** Starting again removes the button that had the focus: the name to type gets it. */
function useFocusOnRestart(challenge: Challenge | undefined) {
  const previous = useRef(challenge);
  useEffect(() => {
    if (previous.current && !challenge) document.querySelector<HTMLElement>(".door input")?.focus();
    previous.current = challenge;
  }, [challenge]);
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

type SignInProps = Pick<SingleSignOn, "provider" | "begin" | "hasAdminToken" | "needsAdministrator"> &
  AnswerProps;

interface AnswerProps {
  /** Receives the session, or what is still needed to open it. */
  onAnswer(answer: SignInAnswer): void | Promise<void>;
}

function SignIn({ provider, begin, hasAdminToken, needsAdministrator, onAnswer }: SignInProps) {
  const { t } = useI18n();
  const [withToken, setWithToken] = useState(false);
  const withoutToken = needsAdministrator ? <FirstAdministratorHint /> : <PasswordForm onAnswer={onAnswer} />;
  return (
    <>
      {provider && (
        <>
          <ProviderButton label={t("Sign in with {provider}", { provider })} begin={begin} />
          <p className="or">{t("or")}</p>
        </>
      )}
      {withToken ? <TokenForm onAnswer={onAnswer} /> : withoutToken}
      {hasAdminToken && (
        <button type="button" className="link" onClick={() => setWithToken(!withToken)}>
          {withToken ? t("Sign in without the token") : t("Sign in with the administrator token")}
        </button>
      )}
    </>
  );
}

function PasswordForm({ onAnswer }: AnswerProps) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  return (
    <SignInForm open={() => createAdminApi().openSession(name.trim(), password)} onAnswer={onAnswer}>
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

function TokenForm({ onAnswer }: AnswerProps) {
  const { t } = useI18n();
  const [token, setToken] = useState("");

  const check = async () => {
    const candidate = token.trim();
    try {
      await createAdminApi(bearer(candidate)).me();
    } catch (failure) {
      const refused = failure instanceof ApiError && failure.status === 401;
      throw refused ? new Error("This token is not the one of the control plane.") : failure;
    }
    return { token: candidate };
  };

  return (
    <SignInForm open={check} onAnswer={onAnswer}>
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

interface SignInFormProps extends AnswerProps {
  open(): Promise<SignInAnswer>;
  children: ReactNode;
}

function SignInForm({ open, onAnswer, children }: SignInFormProps) {
  const { t } = useI18n();
  const { expired } = useSession();
  const { onSubmit, error, busy } = useSubmit(async () => await onAnswer(await open()));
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
