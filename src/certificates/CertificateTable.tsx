import { useAccount } from "../account/AccountProvider";
import type { Certificate } from "../api/types";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { ScrollTable } from "../ui/ScrollTable";
import { Expiry } from "./Expiry";

interface CertificateTableProps {
  certificates: Certificate[];
  onReplace(name: string): void;
  onDelete(name: string): void;
}

export function CertificateTable({ certificates, onReplace, onDelete }: CertificateTableProps) {
  const { t } = useI18n();
  const { administrator } = useAccount();
  return (
    <ScrollTable label={t("Your certificates")}>
      <table>
        <thead>
          <tr>
            <th>{t("Name")}</th>
            <th>{t("Domains served")}</th>
            <th>{t("Signed by")}</th>
            <th>{t("Expires")}</th>
            {administrator && <td />}
          </tr>
        </thead>
        <tbody>
          {certificates.map(({ name, hosts, issuer, not_after, readable }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{hosts.join(", ") || t("None")}</td>
              <td>{issuer}</td>
              <td>
                <Expiry notAfter={not_after} />
                {!readable && <Badge tone="critical">{t("Private key lost, replace it")}</Badge>}
              </td>
              {administrator && (
                <td className="row-actions">
                  <button
                    type="button"
                    className="button small"
                    aria-label={t("Replace {name}", { name })}
                    onClick={() => onReplace(name)}
                  >
                    {t("Replace")}
                  </button>
                  <button
                    type="button"
                    className="button small"
                    aria-label={t("Delete {name}", { name })}
                    onClick={() => onDelete(name)}
                  >
                    {t("Delete")}
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollTable>
  );
}
