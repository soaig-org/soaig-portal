import { useState } from "react";
import { createAdminApi } from "../api/client";
import { useSession } from "../api/session";
import type { Invitation } from "../api/types";
import { useI18n } from "../i18n";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { NewPasswordField } from "../ui/NewPasswordField";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";

/** Reads the code of the link that opened the portal, once. It does not stay in the history. */
export function takeCode(): string | undefined {
  const code = new URLSearchParams(location.hash.slice(1)).get("sign-up");
  if (!code) return undefined;
  history.replaceState(null, "", location.pathname);
  return code;
}

interface SignUpProps {
  /** Absent until the person opens the link of the email. */
  code?: string;
  /** Absent while it loads, and when nobody may sign up. */
  invitation?: Invitation;
}

/** Creates an account: an address first, then what goes with the link that it received. */
export function SignUp({ code, invitation }: SignUpProps) {
  return code ? <AccountForm code={code} invitation={invitation} /> : <AddressForm invitation={invitation} />;
}

function AddressForm({ invitation }: SignUpProps) {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [asked, setAsked] = useState<string>();
  const { onSubmit, error, busy } = useSubmit(async () => {
    await createAdminApi().requestSignUp(email);
    setAsked(email);
  });

  if (asked)
    return (
      <div role="status">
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

function AccountForm({ code, invitation }: SignUpProps & { code: string }) {
  const { t } = useI18n();
  const { signIn } = useSession();
  const [name, setName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const { onSubmit, error, busy } = useSubmit(async () => {
    const account = { code, name, password, first_name: firstName, last_name: lastName };
    signIn((await createAdminApi().createAccount(account)).token);
  });
  const host = invitation && `${name || "…"}.${invitation.host_domain}`;

  return (
    <form onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <TextField
        label={t("Your name, and the one of your workspace")}
        autoComplete="username"
        autoCapitalize="none"
        pattern="[a-z0-9]([a-z0-9\-]{0,61}[a-z0-9])?"
        title={t("Lowercase letters, digits and hyphens")}
        required
        value={name}
        onChange={setName}
        help={host && t("Your APIs will answer on {host}. It never changes.", { host })}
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
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Create my account")}
      </button>
    </form>
  );
}
