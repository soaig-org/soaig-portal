import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import type { Authenticator } from "../api/types";
import { useI18n } from "../i18n";
import { AuthenticatorDialog } from "./AuthenticatorDialog";

/** The authenticator application of the person who is signed in. */
export function AuthenticatorSection({ active, recovery_codes }: Authenticator) {
  const { t } = useI18n();
  const account = useAccount();
  const [isChanging, setIsChanging] = useState(false);
  const action = active ? t("Change the application") : t("Add an application");

  const close = () => {
    setIsChanging(false);
    account.reload();
  };

  return (
    <section className="related">
      <h2>{t("Authenticator application")}</h2>
      <p className="summary">
        {active
          ? t("It gives the code of each sign in. Recovery codes left: {count}.", { count: recovery_codes })
          : t(
              "Google Authenticator, Microsoft Authenticator or another one, to sign in without waiting for an email.",
            )}
      </p>
      <button type="button" className="button" onClick={() => setIsChanging(true)}>
        {action}
      </button>
      {isChanging && <AuthenticatorDialog title={action} onClose={close} />}
    </section>
  );
}
