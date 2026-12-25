import { useId, useState } from "react";
import { useApi } from "../api/session";
import { FACTORS, type Factor, type SecondFactor } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";

/** What the sign in requires after the password. */
export function SecondFactorPage() {
  const { t } = useI18n();
  const api = useApi();
  const { data, error } = useResource("second-factor", () => api.secondFactor());
  return (
    <>
      <PageHeader
        title={t("Two-factor authentication")}
        parent={{ label: t("Users"), to: { page: "users" } }}
      />
      <p className="summary">
        {t("What the sign in asks for after the password. The identity provider checks its own accounts.")}
      </p>
      {error && <ErrorNotice error={error} />}
      {!data && !error && <Loading />}
      {data && <SecondFactorForm secondFactor={data} />}
    </>
  );
}

function SecondFactorForm({ secondFactor }: { secondFactor: SecondFactor }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const [methods, setMethods] = useState(secondFactor.methods);
  const { onSubmit, onChange, error, busy } = useSubmit(async () => {
    await api.saveSecondFactor(methods);
    notify(t("The two-factor authentication is saved."));
  });

  const toggle = (toggled: Factor) =>
    setMethods(FACTORS.filter((factor) => methods.includes(factor) !== (factor === toggled)));
  const { available, users_without_email: withoutEmail } = secondFactor;
  // Someone who already requires a factor that went missing must be able to remove it.
  const mayChange = (factor: Factor) => available.includes(factor) || methods.includes(factor);
  const field = (factor: Factor) => ({
    checked: methods.includes(factor),
    disabled: !mayChange(factor),
    onChange: () => toggle(factor),
  });

  return (
    <form className="small-form" onSubmit={onSubmit} onChange={onChange}>
      {error && <ErrorNotice error={error} />}
      <fieldset className="field alternatives">
        <legend>{t("Accepted methods")}</legend>
        <FactorField
          {...field("app")}
          label={t("Authenticator application")}
          help={
            available.includes("app")
              ? t("Google Authenticator, Microsoft Authenticator or another one, even without network.")
              : t("Needs the file encryption.key on the control plane.")
          }
        />
        <FactorField
          {...field("email")}
          label={t("Code by email")}
          help={
            available.includes("email")
              ? t("Easier, but whoever reads the emails of a person can sign in for them.")
              : t("Needs SOAIG_SMTP_SERVER on the control plane.")
          }
        />
      </fieldset>
      <p>{t(CONSEQUENCES[consequenceOf(methods)])}</p>
      {methods.includes("email") && !methods.includes("app") && withoutEmail > 0 && (
        <Notice tone="warning" title={t("Users without email address: {count}.", { count: withoutEmail })}>
          {t("They cannot sign in until you give them one.")}
        </Notice>
      )}
      {methods.length > 0 && (
        <p className="hint">
          {t("A change closes the sessions of the other users. The personal tokens keep working.")}
        </p>
      )}
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Save")}
      </button>
    </form>
  );
}

const CONSEQUENCES = {
  none: "Without any method, a password is enough.",
  app: "Each person adds the application the next time that they sign in.",
  email: "Each person receives a code when they sign in.",
  both: "Each person receives a code by email, unless they add an application on the page of their account.",
};

function consequenceOf(methods: Factor[]): keyof typeof CONSEQUENCES {
  const [first = "none"] = methods;
  return methods.length > 1 ? "both" : first;
}

interface FactorFieldProps {
  label: string;
  help: string;
  checked: boolean;
  disabled: boolean;
  onChange(): void;
}

function FactorField({ label, help, ...input }: FactorFieldProps) {
  const id = useId();
  return (
    <div>
      <label className="check">
        <input type="checkbox" aria-describedby={id} {...input} />
        {label}
      </label>
      <p id={id} className="hint">
        {help}
      </p>
    </div>
  );
}
