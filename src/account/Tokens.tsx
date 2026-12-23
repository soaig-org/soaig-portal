import { useState } from "react";
import { useApi } from "../api/session";
import { useResource } from "../api/useResource";
import { inMonths } from "../forms/dates";
import { ExpiryField } from "../forms/ExpiryField";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice } from "../ui/Feedback";
import { SecretDialog } from "../ui/SecretDialog";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";

const USUAL_MONTHS = 3;
/** The control plane refuses a token that lasts more than a year. */
const LONGEST = 365 * 86_400_000;

/** The tokens of the user, for soaigctl and for scripts. They have the rights of the user. */
export function Tokens() {
  const { t, date } = useI18n();
  const api = useApi();
  const { data: tokens = [], error, reload } = useResource("tokens", () => api.tokens());
  const [deleting, setDeleting] = useState<string>();

  const remove = async (name: string) => {
    await api.deleteToken(name);
    setDeleting(undefined);
    reload();
  };

  return (
    <section className="related">
      <h2>{t("Personal tokens")}</h2>
      <p className="summary">{t("For soaigctl and your scripts. They have the same rights as you.")}</p>
      {error && <ErrorNotice error={error} />}
      {tokens.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{t("Name")}</th>
                <th>{t("Created")}</th>
                <th>{t("Expires")}</th>
                <td />
              </tr>
            </thead>
            <tbody>
              {tokens.map(({ name, created_at, expires_at }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td className="nowrap">{date(created_at)}</td>
                  <td className="nowrap">{date(expires_at)}</td>
                  <td className="row-actions">
                    <button
                      type="button"
                      className="button small"
                      aria-label={t("Delete {name}", { name })}
                      onClick={() => setDeleting(name)}
                    >
                      {t("Delete")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <CreateToken onCreated={reload} />
      {deleting && (
        <DeleteDialog
          name={deleting}
          consequence={t("What uses this token stops working.")}
          onDelete={() => remove(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </section>
  );
}

function CreateToken({ onCreated }: { onCreated(): void }) {
  const { t } = useI18n();
  const api = useApi();
  const [name, setName] = useState("");
  const [expiresAt, setExpiresAt] = useState<string | undefined>(() => inMonths(USUAL_MONTHS));
  const [secret, setSecret] = useState<string>();

  const { onSubmit, error, busy } = useSubmit(async () => {
    const { token } = await api.createToken(name, expiresAt as string);
    setName("");
    setSecret(token);
    onCreated();
  });

  return (
    <form className="small-form" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <TextField label={t("Name of the token")} autoComplete="off" required value={name} onChange={setName} />
      <ExpiryField
        label="Expires at"
        required
        months={USUAL_MONTHS}
        max={new Date(Date.now() + LONGEST).toISOString()}
        value={expiresAt}
        onChange={setExpiresAt}
      />
      <button type="submit" className="button" disabled={busy}>
        {t("Create a token")}
      </button>
      {secret && (
        <SecretDialog title={t("Copy this token now")} secret={secret} onClose={() => setSecret(undefined)} />
      )}
    </form>
  );
}
