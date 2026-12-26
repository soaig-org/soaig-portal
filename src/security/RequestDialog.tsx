import type { ReactNode } from "react";
import type { FindingRequest, MatchedRule } from "../api/types";
import { useI18n } from "../i18n";
import { Dialog } from "../ui/Dialog";
import { useCountryNames } from "../ui/useCountryNames";

interface RequestDialogProps {
  request: FindingRequest;
  /** What the user may do about a rule. */
  actionOf?(rule: MatchedRule): ReactNode;
  onClose(): void;
}

/** Why a request looks like an attack. */
export function RequestDialog({ request, actionOf, onClose }: RequestDialogProps) {
  const { t, date } = useI18n();
  const nameOf = useCountryNames();
  const facts = {
    [t("Date")]: date(request.at),
    [t("Client")]: request.client,
    ...(request.country && { [t("Country")]: nameOf(request.country) }),
    [t("Consumer")]: request.consumer ?? "–",
    [t("Score")]: request.score,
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
      <ul className="matched-rules">
        {request.rules.map((rule) => (
          <li key={rule.id ?? rule.name}>
            <div>
              <strong>{rule.message ?? rule.name}</strong>
              <span>
                {rule.id && <code>{rule.id}</code>}
                {[...new Set(rule.fields)].map((field) => (
                  <code key={field}>{field}</code>
                ))}
              </span>
            </div>
            {actionOf?.(rule)}
          </li>
        ))}
      </ul>
      <p className="hint">{t("The gateways never send the values of the fields.")}</p>
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t("Close")}
        </button>
      </div>
    </Dialog>
  );
}
