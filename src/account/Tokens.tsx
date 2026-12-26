import { useState } from "react";
import { useApi } from "../api/session";
import type { TokenScope } from "../api/types";
import { useResource } from "../api/useResource";
import { inMonths } from "../forms/dates";
import { ExpiryField } from "../forms/ExpiryField";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { CopyButton } from "../ui/CopyButton";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice } from "../ui/Feedback";
import { SecretDialog } from "../ui/SecretDialog";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";

const USUAL_MONTHS = 3;
/** The control plane refuses a token that lasts more than a year. */
const LONGEST = 365 * 86_400_000;
/** Where the control plane, which also serves the portal, answers the agents. */
const agentAddress = () => `${location.origin}/mcp`;

/** The tokens of the user, for soaigctl, for scripts and for the agents that watch the gateways. */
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
      <p className="summary">{t("For soaigctl, your scripts and your agents.")}</p>
      {error && <ErrorNotice error={error} />}
      {tokens.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{t("Name")}</th>
                <th>{t("Use")}</th>
                <th>{t("Created")}</th>
                <th>{t("Expires")}</th>
                <td />
              </tr>
            </thead>
            <tbody>
              {tokens.map(({ name, created_at, expires_at, scope }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{scope === "monitoring" ? t("Monitoring only") : t("All your rights")}</td>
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
  const [scope, setScope] = useState<TokenScope>();
  const [created, setCreated] = useState<{ token: string; scope?: TokenScope }>();

  const { onSubmit, error, busy } = useSubmit(async () => {
    const { token } = await api.createToken(name, expiresAt as string, scope);
    setName("");
    setCreated({ token, scope });
    onCreated();
  });

  return (
    <form className="small-form" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <TextField label={t("Name of the token")} autoComplete="off" required value={name} onChange={setName} />
      <Alternatives<"all" | TokenScope>
        legend={t("What this token opens")}
        value={scope ?? "all"}
        onChange={(value) => setScope(value === "all" ? undefined : value)}
        options={[
          {
            value: "all",
            label: t("All your rights"),
            help: t("For soaigctl and your scripts. They can do what you can do."),
          },
          {
            value: "monitoring",
            label: t("Monitoring only"),
            help: t("For an AI agent that watches the gateways. It reads their state and changes nothing."),
          },
        ]}
      />
      <ExpiryField
        label="Expires at"
        required
        months={USUAL_MONTHS}
        max={new Date(Date.now() + LONGEST).toISOString()}
        value={expiresAt}
        onChange={setExpiresAt}
      />
      <button type="submit" className="button" aria-disabled={busy}>
        {t("Create a token")}
      </button>
      {created && (
        <SecretDialog
          title={t("Copy this token now")}
          secret={created.token}
          onClose={() => setCreated(undefined)}
        >
          {created.scope && (
            <>
              <p>{t("Give it to your agent, with the address of the MCP server:")}</p>
              <p className="secret">
                <code>{agentAddress()}</code>
                <CopyButton text={agentAddress()} />
              </p>
              <p className="hint">
                {t(
                  "The server answers when the control plane runs with SOAIG_MCP=on, which is off by default.",
                )}
              </p>
            </>
          )}
        </SecretDialog>
      )}
    </form>
  );
}
