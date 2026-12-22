import { useState } from "react";
import { useApi } from "../api/session";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice } from "../ui/Feedback";
import { SecretDialog } from "../ui/SecretDialog";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";

const DAY = 86_400_000;
const USUAL_DAYS = 90;
const MOST_DAYS = 365;

/** The day, as the date fields write it. */
const dayIn = (days: number) => new Date(Date.now() + days * DAY).toISOString().slice(0, 10);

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
                  <td>{date(created_at)}</td>
                  <td>{date(expires_at)}</td>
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
  const [day, setDay] = useState(() => dayIn(USUAL_DAYS));
  const [secret, setSecret] = useState<string>();

  const { onSubmit, error, busy } = useSubmit(async () => {
    const { token } = await api.createToken(name, new Date(day).toISOString());
    setName("");
    setSecret(token);
    onCreated();
  });

  return (
    <form className="small-form" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <TextField label={t("Name of the token")} autoComplete="off" required value={name} onChange={setName} />
      <TextField
        label={t("Expires on")}
        type="date"
        required
        min={dayIn(1)}
        max={dayIn(MOST_DAYS)}
        value={day}
        onChange={setDay}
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
