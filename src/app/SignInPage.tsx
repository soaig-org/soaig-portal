import { type FormEvent, useState } from "react";
import { ApiError, createAdminApi } from "../api/client";
import { useSession } from "../api/session";
import { useI18n } from "../i18n";
import { ErrorNotice, Notice } from "../ui/Feedback";
import logo from "../ui/soaig-logo-dark.svg";

export function SignInPage() {
  const { t } = useI18n();
  const { signIn, expired } = useSession();
  const [token, setToken] = useState("");
  const [error, setError] = useState<Error>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    const candidate = token.trim();
    try {
      await createAdminApi(candidate).snapshot();
      signIn(candidate);
    } catch (failure) {
      const refused = failure instanceof ApiError && failure.status === 401;
      setError(refused ? new Error("This token is not the one of the control plane.") : (failure as Error));
      setBusy(false);
    }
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
      <form onSubmit={submit}>
        {expired && !error && <Notice tone="warning">{t("The session has ended. Sign in again.")}</Notice>}
        {error && <ErrorNotice error={error} />}
        <label htmlFor="token">{t("Administrator token")}</label>
        <input
          id="token"
          type="password"
          required
          autoComplete="current-password"
          aria-describedby="token-help"
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
        <p id="token-help" className="hint">
          {t("The value of SOAIG_ADMIN_TOKEN on the control plane. This tab forgets it when it is closed.")}
        </p>
        <button type="submit" className="button primary" disabled={busy}>
          {t("Sign in")}
        </button>
      </form>
    </main>
  );
}
