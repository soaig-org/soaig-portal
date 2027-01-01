import type { ReactNode } from "react";
import type { IssuedCertificate } from "../api/types";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { ScrollTable } from "../ui/ScrollTable";
import { Expiry } from "./Expiry";

interface IssuedTableProps<Certificate extends IssuedCertificate> {
  label: string;
  ownerLabel: string;
  /** The name of who shows the certificate. */
  ownerOf(certificate: Certificate): string;
  /** What else there is to know about it, beside the name. */
  about?(certificate: Certificate): ReactNode;
  certificates: Certificate[];
  isEditor: boolean;
  /** To revoke it, or to forget an expired one. */
  onRemove(certificate: NoInfer<Certificate>): void;
}

export const hasExpired = ({ not_after }: IssuedCertificate) => Date.parse(not_after) <= Date.now();

export function IssuedTable<Certificate extends IssuedCertificate>(props: IssuedTableProps<Certificate>) {
  const { label, ownerLabel, ownerOf, about, certificates, isEditor, onRemove } = props;
  const { t, date } = useI18n();
  return (
    <ScrollTable label={label}>
      <table>
        <thead>
          <tr>
            <th>{ownerLabel}</th>
            <th>{t("Serial number")}</th>
            <th>{t("Created by")}</th>
            <th>{t("Expires")}</th>
            {isEditor && <td />}
          </tr>
        </thead>
        <tbody>
          {certificates.map((certificate) => {
            const { serial, created_by, not_after, revoked_at } = certificate;
            return (
              <tr key={serial}>
                <th scope="row">
                  {ownerOf(certificate)} {about?.(certificate)}
                </th>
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
                    {!revoked_at && (
                      <Remove
                        name={ownerOf(certificate)}
                        certificate={certificate}
                        onRemove={() => onRemove(certificate)}
                      />
                    )}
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

interface RemoveProps {
  name: string;
  certificate: IssuedCertificate;
  onRemove(): void;
}

function Remove({ name, certificate, onRemove }: RemoveProps) {
  const { t } = useI18n();
  const label = hasExpired(certificate) ? t("Delete") : t("Revoke");
  return (
    <button
      type="button"
      className="button small"
      aria-label={`${label} ${name} ${certificate.serial.slice(0, 8)}`}
      onClick={onRemove}
    >
      {label}
    </button>
  );
}
