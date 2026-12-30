import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { TurnOnPlugin } from "../plugins/TurnOnPlugin";
import { ErrorNotice, Loading, ReadOnlyNotice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { PluginLogo } from "../ui/PluginLogo";
import { Connection } from "./Connection";
import { exposureOf } from "./mcp";
import { ToolImport } from "./ToolImport";

/** Offers a service to AI agents, from its OpenAPI document. */
export function McpPage({ workspace, service }: { workspace: string; service: string }) {
  const { t } = useI18n();
  const api = useApi();
  const editable = useAccount().mayEdit(workspace);
  const {
    data: exposure,
    error,
    reload,
  } = useResource(`${workspace}/${service}`, async () =>
    exposureOf(
      ...(await Promise.all([
        api.get(workspace, "services", service),
        api.list(workspace, "routes"),
        api.list(workspace, "plugins"),
      ])),
    ),
  );

  return (
    <>
      <PageHeader
        title={t("{name} for AI agents", { name: service })}
        parent={{ label: service, to: { page: "edit", workspace, kind: "services", name: service } }}
        logo={<PluginLogo plugin="mcp" />}
      />
      <p className="summary">
        {t(
          "Agents discover the operations of this API and call them over MCP, the Model Context Protocol. Keys, quotas and logs apply as for any request.",
        )}
      </p>
      {error && <ErrorNotice error={error} />}
      {!exposure && !error && <Loading />}
      {exposure?.binding && <Connection exposure={exposure} binding={exposure.binding} reload={reload} />}
      {exposure && !editable && <ReadOnlyNotice />}
      {exposure && editable && (
        <TurnOnPlugin plugin="mcp">
          <ToolImport
            // Starts again once the tools are saved.
            key={exposure.binding?.updated_at}
            exposure={exposure}
            onSaved={reload}
          />
        </TurnOnPlugin>
      )}
    </>
  );
}
