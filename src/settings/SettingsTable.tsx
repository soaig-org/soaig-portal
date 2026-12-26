import type { Setting } from "../api/types";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { ScrollTable } from "../ui/ScrollTable";

export function SettingsTable({ settings }: { settings: Setting[] }) {
  const { t } = useI18n();
  return (
    <ScrollTable label={t("System settings")}>
      <table>
        <thead>
          <tr>
            <th>{t("Setting")}</th>
            <th>{t("Active value")}</th>
            <th>{t("Default")}</th>
          </tr>
        </thead>
        <tbody>
          {settings.map((setting) => (
            <tr key={setting.name}>
              <th scope="row" className="setting">
                <code>{setting.name}</code>
                {setting.description && <small>{t(setting.description)}</small>}
              </th>
              <td>
                <Value {...setting} />{" "}
                {setting.changed && !setting.hidden && <Badge tone="neutral">{t("Changed")}</Badge>}
              </td>
              <td>{setting.default ? <code>{setting.default}</code> : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollTable>
  );
}

function Value({ value, changed, hidden }: Setting) {
  const { t } = useI18n();
  if (hidden && changed) return t("Set, hidden");
  return value ? <code>{value}</code> : t("Not set");
}
