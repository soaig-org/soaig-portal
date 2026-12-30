import type { ClientCertificate } from "../api/types";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { ScrollTable } from "../ui/ScrollTable";
import { Expiry } from "./Expiry";

interface IssuedTableProps {
  certificates: ClientCertificate[];
  isEditor: boolean;
  /** To revoke it, or to forget an expired one. */
  onRemove(certificate: ClientCertificate): void;
}

export const hasExpired = ({ not_after }: ClientCertificate) => Date.parse(not_after) <= Date.now();

export function IssuedTable({ certificates, isEditor, onRemove }: IssuedTableProps) {
  const { t, date } = useI18n();
  return (
    <ScrollTable label={t("Certificates signed by Soaig")}>
      <table>
        <thead>
          <tr>
            <th>{t("Client")}</th>
            <th>{t("Serial number")}</th>
            <th>{t("Created by")}</th>
            <th>{t("Expires")}</th>
            {isEditor && <td />}
          </tr>
        </thead>
        <tbody>
          {certificates.map((certificate) => {
            const { serial, name, created_by, not_after, revoked_at } = certificate;
            return (
              <tr key={serial}>
                <th scope="row">{name}</th>
                <td>
                  <code title={serial}>{serial.slice(0, 8)}</code>
                </td>
                <td>{created_by}</td>
                <td>
                  {revoked_at ? (
                    <Badge tone="neutral">{t("Revoked on {date}", { date: date(revoked_at) })}</Badge>
                  ) : (
                    <Expiry notAfter={not_after} />
                  )}
                </td>
                {isEditor && (
                  <td className="row-actions">
                    {!revoked_at && <Remove certificate={certificate} onRemove={onRemove} />}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </ScrollTable>
  );
}

function Remove({
  certificate,
  onRemove,
}: Pick<IssuedTableProps, "onRemove"> & { certificate: ClientCertificate }) {
  const { t } = useI18n();
  const { name, serial } = certificate;
  const label = hasExpired(certificate) ? t("Delete") : t("Revoke");
  return (
    <button
      type="button"
      className="button small"
      aria-label={`${label} ${name} ${serial.slice(0, 8)}`}
      onClick={() => onRemove(certificate)}
    >
      {label}
    </button>
  );
}
