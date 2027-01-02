import { useState } from "react";
import type { LiveRequest } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { Badge, type Tone } from "../ui/Badge";
import { Dialog } from "../ui/Dialog";
import { useCountryNames } from "../ui/useCountryNames";

export function LiveTable({ requests }: { requests: LiveRequest[] }) {
  const { t, time } = useI18n();
  const durationOf = useDurations();
  const [shown, setShown] = useState<LiveRequest>();
  return (
    <>
      <div className="table-scroll">
        <table>
          <caption>{t("Live requests")}</caption>
          <thead>
            <tr>
              <th>{t("Time")}</th>
              <th>{t("Status")}</th>
              <th>{t("Request")}</th>
              <th className="numeric">{t("Duration")}</th>
              <th>{t("Route")}</th>
              <th>{t("Client")}</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={`${request.gateway}/${request.request_id}`}>
                <td className="nowrap">{time(request.at)}</td>
                <td>
                  <Badge tone={toneOf(request.status)}>{request.status}</Badge>
                </td>
                <th scope="row">
                  <button type="button" className="link" onClick={() => setShown(request)}>
                    <code>
                      {request.method} {request.path}
                    </code>
                  </button>
                  <small>{request.host}</small>
                </th>
                <td className="numeric">{durationOf(request.duration_ms)}</td>
                <td className="nowrap">
                  <RouteLink request={request} />
                  {request.workspace && <small>{request.workspace}</small>}
                </td>
                <td className="nowrap">{request.consumer ?? request.client}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown && <LiveRequestDialog request={shown} onClose={() => setShown(undefined)} />}
    </>
  );
}

function toneOf(status: number): Tone {
  if (status >= 500) return "critical";
  return status >= 400 ? "warning" : "good";
}

function useDurations(): (milliseconds: number) => string {
  const { number } = useI18n();
  return (milliseconds) =>
    number(milliseconds, {
      style: "unit",
      unit: "millisecond",
      maximumFractionDigits: milliseconds < 10 ? 1 : 0,
    });
}

function RouteLink({ request: { workspace, route } }: { request: LiveRequest }) {
  const { t } = useI18n();
  if (!workspace || !route) return t("No route");
  return <Link to={{ page: "edit", workspace, kind: "routes", name: route }}>{route}</Link>;
}

/** What does not fit in a row, and the identifier that finds the request in the logs. */
function LiveRequestDialog({ request, onClose }: { request: LiveRequest; onClose(): void }) {
  const { t, date, time } = useI18n();
  const nameOf = useCountryNames();
  const durationOf = useDurations();
  const facts = {
    [t("Date")]: date(request.at),
    [t("Time")]: time(request.at),
    [t("Status")]: request.status,
    [t("Duration")]: durationOf(request.duration_ms),
    [t("Host")]: request.host,
    [t("Workspace")]: request.workspace ?? "–",
    [t("Service")]: request.service ?? "–",
    [t("Route")]: <RouteLink request={request} />,
    [t("Client")]: request.client,
    ...(request.country && { [t("Country")]: nameOf(request.country) }),
    [t("Consumer")]: request.consumer ?? "–",
    [t("Gateway")]: request.gateway,
    [t("Identifier in the logs")]: <code>{request.request_id}</code>,
  };
  return (
    <Dialog title={`${request.method} ${request.path}`} onClose={onClose}>
      <dl className="facts">
        {Object.entries(facts).map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="hint">{t("The gateways never send the query, the headers nor the body of a request.")}</p>
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t("Close")}
        </button>
      </div>
    </Dialog>
  );
}
