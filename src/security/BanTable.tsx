import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { Ban } from "../api/types";
import { Link } from "../app/router";
import { focusTitle } from "../app/useArrival";
import { useI18n } from "../i18n";
import { ErrorNotice } from "../ui/Feedback";
import { useToast } from "../ui/Toast";
import { useCountryNames } from "../ui/useCountryNames";

interface BanTableProps {
  bans: Ban[];
  /** Tells which workspace refuses each address. */
  everyWorkspace: boolean;
  onLifted(): void;
}

export function BanTable({ bans, everyWorkspace, onLifted }: BanTableProps) {
  const { t, number, date } = useI18n();
  const { mayEdit } = useAccount();
  // Only the plugins that ask AbuseIPDB have one.
  const someScore = bans.some(({ abuse_score }) => abuse_score !== undefined);
  // Only the routes with the plugin geoip have one.
  const someCountry = bans.some(({ country }) => country !== undefined);
  const nameOf = useCountryNames();
  const { lift, busy, error } = useLift(onLifted);
  return (
    <>
      {error && <ErrorNotice error={error} />}
      <div className="table-scroll">
        <table>
          <caption>{t("Banned addresses")}</caption>
          <thead>
            <tr>
              <th>{t("Address")}</th>
              {someCountry && <th>{t("Country")}</th>}
              {everyWorkspace && <th>{t("Workspace")}</th>}
              <th>{t("Route")}</th>
              <th>{t("Reason")}</th>
              {someScore && <th className="numeric">{t("AbuseIPDB score")}</th>}
              <th>{t("Banned until")}</th>
              <td />
            </tr>
          </thead>
          <tbody>
            {bans.map((ban) => (
              <tr key={`${ban.workspace}/${ban.address}`}>
                <th scope="row">
                  <code>{ban.address}</code>
                  {ban.bans > 1 && <small> {t("Ban number {count}", { count: ban.bans })}</small>}
                </th>
                {someCountry && <td>{ban.country ? nameOf(ban.country) : "–"}</td>}
                {everyWorkspace && <td>{ban.workspace}</td>}
                <td>
                  <Link to={{ page: "route-security", workspace: ban.workspace, route: ban.route }}>
                    {ban.route}
                  </Link>
                </td>
                <td className="nowrap">
                  {ban.refusals
                    ? t("Requests over a limit: {count}", { count: number(ban.refusals) })
                    : t("Attacks: {count}", { count: number(ban.attacks) })}
                </td>
                {someScore && (
                  <td className="numeric">{ban.abuse_score === undefined ? "–" : number(ban.abuse_score)}</td>
                )}
                <td className="nowrap">{date(ban.expires_at)}</td>
                <td className="row-actions">
                  {mayEdit(ban.workspace) && (
                    <button
                      type="button"
                      className="button small"
                      aria-label={t("Lift the ban of {address}", { address: ban.address })}
                      aria-disabled={busy}
                      onClick={() => lift(ban)}
                    >
                      {t("Lift the ban")}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function useLift(onLifted: () => void) {
  const api = useApi();
  const { t } = useI18n();
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error>();

  const lift = async ({ workspace, address }: Ban) => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await api.liftBan(workspace, address);
      notify(t("The ban of {address} is lifted. The gateways apply it within seconds.", { address }));
      onLifted();
      focusTitle();
    } catch (failure) {
      setError(failure as Error);
    }
    setBusy(false);
  };
  return { lift, busy, error };
}
