import { useState } from "react";
import { useApi } from "../api/session";
import type { JoinToken } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";

interface JoinTokensProps {
  tokens: JoinToken[];
  onRevoked(): void;
}

/** The tokens with which a gateway can still join. */
export function JoinTokens({ tokens, onRevoked }: JoinTokensProps) {
  const { t, date } = useI18n();
  const api = useApi();
  const [revoking, setRevoking] = useState<string>();

  const revoke = async (name: string) => {
    await api.deleteJoinToken(name);
    setRevoking(undefined);
    onRevoked();
  };

  return (
    <section className="related">
      <h2>{t("Tokens that still work")}</h2>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>{t("Name")}</th>
              <th>{t("For what")}</th>
              <th>{t("Expires")}</th>
              <th>{t("Last use")}</th>
              <td />
            </tr>
          </thead>
          <tbody>
            {tokens.map(({ name, cluster, expires_at, last_used_at }) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>
                  {cluster ? (
                    <Link to={{ page: "cluster", name: cluster }}>{cluster}</Link>
                  ) : (
                    t("One gateway")
                  )}
                </td>
                <td className="nowrap">{date(expires_at)}</td>
                <td className="nowrap">{last_used_at ? date(last_used_at) : "–"}</td>
                <td className="row-actions">
                  <button
                    type="button"
                    className="button small"
                    aria-label={t("Revoke {name}", { name })}
                    onClick={() => setRevoking(name)}
                  >
                    {t("Revoke")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {revoking && (
        <DeleteDialog
          name={revoking}
          title={t("Revoke {name}?", { name: revoking })}
          action={t("Revoke")}
          consequence={t("No gateway can join with this token any more. Those that joined stay.")}
          onDelete={() => revoke(revoking)}
          onClose={() => setRevoking(undefined)}
        />
      )}
    </section>
  );
}
