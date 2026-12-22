import type { McpTool } from "../api/types";
import { useI18n } from "../i18n";

interface ToolTableProps {
  tools: McpTool[];
  onChange(tools: McpTool[]): void;
}

/** The operations of an API, to choose the ones that agents may call. */
export function ToolTable({ tools, onChange }: ToolTableProps) {
  const { t } = useI18n();
  const enableAll = (enabled: boolean) => onChange(tools.map((tool) => ({ ...tool, enabled })));
  return (
    <>
      <p className="hint">
        {t("Only the operations that read are selected. The others can change data: choose them with care.")}
      </p>
      <div className="tool-actions">
        <button type="button" className="button small" onClick={() => enableAll(true)}>
          {t("Select everything")}
        </button>
        <button type="button" className="button small" onClick={() => enableAll(false)}>
          {t("Select nothing")}
        </button>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>{t("Tool")}</th>
              <th>{t("Operation")}</th>
              <th>{t("Description")}</th>
            </tr>
          </thead>
          <tbody>
            {tools.map((tool, index) => (
              <tr key={tool.name}>
                <th scope="row">
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={tool.enabled}
                      onChange={(e) => onChange(tools.with(index, { ...tool, enabled: e.target.checked }))}
                    />
                    {tool.name}
                  </label>
                </th>
                <td>
                  <code>
                    {tool.method} {tool.path}
                  </code>
                </td>
                <td>{tool.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
