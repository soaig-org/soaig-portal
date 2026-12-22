import type { McpTool } from "../api/types";
import { useI18n } from "../i18n";

interface ToolTableProps {
  tools: McpTool[];
  onChange(tools: McpTool[]): void;
}

function withView({ view: _, ...tool }: McpTool, shown: boolean): McpTool {
  return shown ? { ...tool, view: "data" } : tool;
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
      <p className="hint">
        {t(
          "With an interface, the chat applications that support MCP Apps show the answer as a table or as fields. The others show text.",
        )}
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
              <th>{t("Interface")}</th>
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
                <td>
                  <label className="check">
                    <input
                      type="checkbox"
                      aria-label={t("Interface of {name}", { name: tool.name })}
                      checked={tool.view === "data"}
                      onChange={(e) => onChange(tools.with(index, withView(tool, e.target.checked)))}
                    />
                    {t("Table or fields")}
                  </label>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
