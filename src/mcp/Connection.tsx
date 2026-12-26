import type { StoredObject } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { highlight } from "../objects/highlight";
import { ObjectSwitch } from "../objects/ObjectSwitch";
import { CopyButton } from "../ui/CopyButton";
import { Notice } from "../ui/Feedback";
import { useIsAllowed, useWorkspaceHosts } from "../workspaces/WorkspacesProvider";
import { clientConfiguration, type Endpoint, EXAMPLE_HOST, type Exposure, endpointsOf } from "./mcp";

interface ConnectionProps {
  exposure: Exposure;
  binding: StoredObject;
  reload(): void;
}

/** How agents connect to a service that is already offered to them. */
export function Connection({ exposure, binding, reload }: ConnectionProps) {
  const { t } = useI18n();
  const { workspace, name } = exposure.service;
  const endpoints = endpointsOf(exposure, useWorkspaceHosts(workspace));
  const mayAskForKey = useIsAllowed(workspace, "key-auth");
  const [first] = endpoints;
  return (
    <section className="mcp-connection">
      <header>
        <h2>{t("Connect an agent")}</h2>
        <ObjectSwitch kind="plugins" object={binding} onChange={reload} />
        <Link to={{ page: "edit", workspace, kind: "plugins", name: binding.name }} className="button small">
          {t("Tools and settings")}
        </Link>
      </header>
      {endpoints.map((endpoint) => (
        <Warnings key={endpoint.route} endpoint={endpoint} />
      ))}
      {endpoints.some(({ credentials }) => !credentials) && (
        <Notice tone="warning" title={t("Anyone who reaches the gateway can call these tools.")}>
          {mayAskForKey && (
            <Link
              to={{ page: "new", workspace, kind: "plugins", preset: { plugin: "key-auth", service: name } }}
            >
              {t("Ask for a key")}
            </Link>
          )}
        </Notice>
      )}
      {!first && (
        <Notice tone="warning" title={t("No route leads to this service yet.")}>
          <Link to={{ page: "new", workspace, kind: "routes", preset: { service: name } }}>
            {t("New route")}
          </Link>
        </Notice>
      )}
      {first && (
        <>
          <ul className="lines" aria-label={t("Addresses")}>
            {endpoints.map(({ route, url }) => (
              <li key={route}>
                <code>{url}</code>
                <CopyButton text={url} />
              </li>
            ))}
          </ul>
          {endpoints.some(({ url }) => url.includes(EXAMPLE_HOST)) && (
            <p className="hint">
              {t("Replace {host} by the address of your gateway.", { host: EXAMPLE_HOST })}
            </p>
          )}
          <ClientConfiguration code={clientConfiguration(name, first)} />
        </>
      )}
    </section>
  );
}

function Warnings({ endpoint: { route, refusesPost, keepsPath } }: { endpoint: Endpoint }) {
  const { t } = useI18n();
  return (
    <>
      {refusesPost && (
        <Notice tone="critical">
          {t("The route {route} refuses POST requests. Agents need them: add POST to its methods.", {
            route,
          })}
        </Notice>
      )}
      {keepsPath && (
        <Notice tone="warning">
          {t(
            "The route {route} keeps its path when it calls the service. The path of each tool comes after it.",
            { route },
          )}
        </Notice>
      )}
    </>
  );
}

function ClientConfiguration({ code }: { code: string }) {
  const { t } = useI18n();
  return (
    <section className="terminal" aria-label={t("Configuration of the agent")}>
      <div className="code-header">
        <CopyButton text={code} />
      </div>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard must be able to scroll it */}
      <pre tabIndex={0}>{highlight(code)}</pre>
    </section>
  );
}
