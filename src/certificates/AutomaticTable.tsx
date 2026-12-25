import type { AutomaticCertificate } from "../api/types";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { Expiry } from "./Expiry";

interface AutomaticTableProps {
  certificates: AutomaticCertificate[];
  onRefresh(): void;
}

/** What the control plane obtained for each domain, or why it did not. */
export function AutomaticTable({ certificates, onRefresh }: AutomaticTableProps) {
  const { t } = useI18n();
  return (
    <>
      {certificates.length > 0 && (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard scrolls it on a small screen
        <section className="table-scroll" tabIndex={0} aria-label={t("Automatic certificates")}>
          <table>
            <thead>
              <tr>
                <th>{t("Domain")}</th>
                <th>{t("State")}</th>
                <th>{t("Expires")}</th>
              </tr>
            </thead>
            <tbody>
              {certificates.map((automatic) => (
                <tr key={automatic.host}>
                  <th scope="row">{automatic.host}</th>
                  <td>
                    <AutomaticState automatic={automatic} />
                  </td>
                  <td>
                    {automatic.certificate ? (
                      <Expiry notAfter={automatic.certificate.not_after} isRenewed />
                    ) : (
                      "–"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {certificates.some(isAwaited) && <p className="hint">{t("The first ones come in a minute or two.")}</p>}
      <button type="button" className="button" onClick={onRefresh}>
        {t("Refresh")}
      </button>
    </>
  );
}

const isAwaited = ({ certificate, problem }: AutomaticCertificate) => !certificate && !problem;

function AutomaticState({ automatic }: { automatic: AutomaticCertificate }) {
  const { t, date, explain } = useI18n();
  const { problem, certificate, next_at } = automatic;
  if (problem) {
    return (
      <>
        <Badge tone={certificate ? "warning" : "critical"}>{t("Not obtained")}</Badge> {explain(problem)}{" "}
        {t("Next attempt: {date}.", { date: date(next_at) })}
      </>
    );
  }
  return certificate ? (
    <Badge tone="good">{t("Obtained")}</Badge>
  ) : (
    <Badge tone="neutral">{t("Requested")}</Badge>
  );
}
