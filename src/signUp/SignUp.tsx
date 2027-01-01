import { useState } from "react";
import { createAdminApi } from "../api/client";
import type { Proof } from "../api/singleSignOn";
import type { Invitation, SignInAnswer } from "../api/types";
import { ProviderButton } from "../app/ProviderButton";
import { useI18n } from "../i18n";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { NewPasswordField } from "../ui/NewPasswordField";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";

/** Reads the code of the link that opened the portal, once. It does not stay in the history. */
export function takeCode(link: "sign-up" | "admin-link"): string | undefined {
  const code = new URLSearchParams(location.hash.slice(1)).get(link);
  if (!code) return undefined;
  history.replaceState(null, "", location.pathname);
  return code;
}

interface SignUpProps {
  /** Absent until the person opens the link of the email. */
  code?: string;
  /** Absent until the person comes back from the identity provider. */
  newcomer?: Proof;
  /** Absent while it loads, and when nobody may sign up. */
  invitation?: Invitation;
  /** Name of the identity provider, if any. */
  provider?: string;
  /** Leaves for the identity provider. */
  begin(): void;
  /** Receives the session of the new account, or what is still needed to open it. */
  onAnswer(answer: SignInAnswer): void | Promise<void>;
}

/** Creates an account: the person proves who they are first, then chooses its name. */
export function SignUp({ code, newcomer, invitation, provider, begin, onAnswer }: SignUpProps) {
  const { t } = useI18n();
  if (newcomer) return <WorkspaceForm proof={newcomer} invitation={invitation} onAnswer={onAnswer} />;
  if (code) return <AccountForm code={code} invitation={invitation} onAnswer={onAnswer} />;
  const sendsEmails = invitation?.emails ?? true;
  return (
    <>
      {provider && <ProviderButton label={t("Sign up with {provider}", { provider })} begin={begin} />}
      {provider && sendsEmails && <p className="or">{t("or")}</p>}
      {sendsEmails && <AddressForm invitation={invitation} />}
    </>
  );
}

/** For what replaces the form that had the focus. Outside of the component, so that it only runs once. */
export const focus = (element: HTMLElement | null) => element?.focus();

interface InvitedProps {
  invitation?: Invitation;
}

function AddressForm({ invitation }: InvitedProps) {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [asked, setAsked] = useState<string>();
  const { onSubmit, error, busy } = useSubmit(async () => {
    await createAdminApi().requestSignUp(email);
    setAsked(email);
  });

  if (asked)
    return (
      <div ref={focus} className="answer" tabIndex={-1}>
        <Notice tone="neutral" title={t("Open the link that you receive")}>
          <p>{t("We write to {email}. The link works for an hour.", { email: asked })}</p>
          <p>{t("Nothing after five minutes? Look at the spam, then ask again.")}</p>
        </Notice>
      </div>
    );
  return (
    <form onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <TextField
        label={t("Work email")}
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={setEmail}
        help={
          invitation &&
          t("In one of these domains: {domains}.", { domains: invitation.email_domains.join(", ") })
        }
      />
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Receive a link")}
      </button>
    </form>
  );
}

type AccountFormProps = InvitedProps & Pick<SignUpProps, "onAnswer">;

function AccountForm({ code, invitation, onAnswer }: AccountFormProps & { code: string }) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const { onSubmit, error, busy } = useSubmit(async () => {
    if (repeated !== password) throw new Error("The two passwords are different.");
    const account = { code, name, password, first_name: firstName, last_name: lastName };
    await onAnswer(await createAdminApi().createAccount(account));
  });

  return (
    <form onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <NameField
        label={t("Your name, and the one of your workspace")}
        invitation={invitation}
        value={name}
        onChange={setName}
      />
      <TextField
        label={t("First name")}
        autoComplete="given-name"
        maxLength={100}
        required
        value={firstName}
        onChange={setFirstName}
      />
      <TextField
        label={t("Last name")}
        autoComplete="family-name"
        maxLength={100}
        required
        value={lastName}
        onChange={setLastName}
      />
      <NewPasswordField label={t("Password")} required value={password} onChange={setPassword} />
      <TextField
        label={t("The same password again")}
        type="password"
        autoComplete="new-password"
        required
        value={repeated}
        onChange={setRepeated}
      />
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Create my account")}
      </button>
    </form>
  );
}

/** The identity provider already told who the person is. */
function WorkspaceForm({ proof, invitation, onAnswer }: AccountFormProps & { proof: Proof }) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const { onSubmit, error, busy } = useSubmit(async () => {
    const { code, verifier } = proof;
    await onAnswer(await createAdminApi().createAccount({ code, verifier, name }));
  });
  return (
    <form onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <NameField
        label={t("Name of your workspace")}
        invitation={invitation}
        value={name}
        onChange={setName}
      />
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Create my workspace")}
      </button>
    </form>
  );
}

interface NameFieldProps extends InvitedProps {
  label: string;
  value: string;
  onChange(name: string): void;
}

/** A name that begins the host of the workspace. */
function NameField({ invitation, value, ...field }: NameFieldProps) {
  const { t } = useI18n();
  const host = invitation && `${value || "…"}.${invitation.host_domain}`;
  return (
    <TextField
      {...field}
      value={value}
      autoComplete="username"
      autoCapitalize="none"
      pattern="[a-z0-9]([a-z0-9\-]{0,61}[a-z0-9])?"
      title={t("Lowercase letters, digits and hyphens")}
      required
      help={host && t("Your APIs will answer on {host}. It never changes.", { host })}
    />
  );
}
