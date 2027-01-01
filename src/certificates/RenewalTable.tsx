import type { ServerRenewal } from "../api/types";
import { useI18n } from "../i18n";
import { ScrollTable } from "../ui/ScrollTable";

interface RenewalTableProps {
  renewals: ServerRenewal[];
  isEditor: boolean;
  onStop(renewal: ServerRenewal): void;
}

/** The servers that ask for their certificates themselves. */
export function RenewalTable({ renewals, isEditor, onStop }: RenewalTableProps) {
  const { t, date } = useI18n();
  return (
    <ScrollTable label={t("Automatic renewal")}>
      <table>
        <thead>
          <tr>
            <th>{t("Automatic renewal")}</th>
            <th>{t("Created by")}</th>
            <th>{t("Last use")}</th>
            {isEditor && <td />}
          </tr>
        </thead>
        <tbody>
          {renewals.map((renewal) => {
            const { service, created_by, last_used_at } = renewal;
            return (
              <tr key={service}>
                <th scope="row">{service}</th>
                <td>{created_by}</td>
                <td>{last_used_at ? date(last_used_at) : t("Never")}</td>
                {isEditor && (
                  <td className="row-actions">
                    <button
                      type="button"
                      className="button small"
                      aria-label={t("Stop the renewal of {name}", { name: service })}
                      onClick={() => onStop(renewal)}
                    >
                      {t("Stop")}
                    </button>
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
