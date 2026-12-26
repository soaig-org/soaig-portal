import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { McpConfig, McpTool, SkippedOperation, ToolProposal } from "../api/types";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { documentOf } from "../objects/document";
import { suggestedName } from "../objects/formSchema";
import { ErrorNotice } from "../ui/Feedback";
import { TextField } from "../ui/TextField";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";
import { type Exposure, keepChoices, pathAfterService } from "./mcp";
import { ToolTable } from "./ToolTable";

interface ToolImportProps {
  exposure: Exposure;
  onSaved(): void;
}

/** Reads an OpenAPI document, then offers the chosen operations. */
export function ToolImport({ exposure: { service, binding }, onSaved }: ToolImportProps) {
  const { t } = useI18n();
  const api = useApi();
  const [proposal, setProposal] = useState<ToolProposal>();
  const current = binding?.config as McpConfig | undefined;

  const read = async (content: string) => {
    const { base_path, tools, skipped } = await api.proposeTools(content);
    setProposal({
      base_path: pathAfterService(base_path, service),
      tools: keepChoices(tools, current?.tools),
      skipped,
    });
  };
  return (
    <section className="related">
      <h2>{binding ? t("Update the tools") : t("Choose the tools")}</h2>
      <p className="summary">
        {binding
          ? t("Give a newer OpenAPI document. The tools that you turned on or off stay so.")
          : t("Give the OpenAPI document of the API: each operation becomes a tool.")}
      </p>
      {proposal ? (
        <ToolChoice
          exposure={{ service, binding }}
          proposal={proposal}
          onSaved={onSaved}
          onCancel={() => setProposal(undefined)}
        />
      ) : (
        <DocumentForm onRead={read} />
      )}
    </section>
  );
}

function DocumentForm({ onRead }: { onRead(content: string): Promise<void> }) {
  const { t } = useI18n();
  const id = useId();
  const [content, setContent] = useState("");
  const { onSubmit, error, busy } = useSubmit(() => onRead(content));
  return (
    <form className="mcp-document" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <div className="field">
        <label htmlFor={`${id}-file`}>{t("OpenAPI file, in YAML or JSON")}</label>
        <input
          id={`${id}-file`}
          type="file"
          accept=".yaml,.yml,.json"
          onChange={async (e) => setContent((await e.target.files?.[0]?.text()) ?? "")}
        />
      </div>
      <div className="field">
        <label htmlFor={`${id}-text`}>{t("Or paste it here")}</label>
        <textarea
          id={`${id}-text`}
          rows={8}
          required
          spellCheck={false}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </div>
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Read the operations")}
      </button>
    </form>
  );
}

interface ToolChoiceProps {
  exposure: Pick<Exposure, "service" | "binding">;
  proposal: ToolProposal;
  onSaved(): void;
  onCancel(): void;
}

function ToolChoice({ exposure: { service, binding }, proposal, onSaved, onCancel }: ToolChoiceProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const [tools, setTools] = useState<McpTool[]>(proposal.tools);
  const [basePath, setBasePath] = useState(proposal.base_path);
  const count = tools.filter(({ enabled }) => enabled).length;

  const { onSubmit, error, busy } = useSubmit(async () => {
    const { workspace } = service;
    const settings = { base_path: basePath, tools };
    if (binding) {
      // Read again: someone else may have changed the other settings.
      const { config, ...others } = documentOf(await api.get(workspace, "plugins", binding.name));
      const document = { ...others, config: { ...(config as object), ...settings } };
      await api.replace(workspace, "plugins", binding.name, document);
    } else {
      const name = suggestedName("mcp", { service: service.name });
      await api.create(workspace, "plugins", {
        name,
        plugin: "mcp",
        service: service.name,
        config: settings,
      });
    }
    refresh();
    notify(t("Agents can use {name} within seconds.", { name: service.name }));
    onSaved();
  });

  return (
    <form className="mcp-tools" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <ToolTable tools={tools} onChange={setTools} />
      <SkippedOperations operations={proposal.skipped} />
      <TextField
        label={t("Base path")}
        help={t("Path of the service that comes before the path of every tool.")}
        value={basePath}
        onChange={setBasePath}
        required
      />
      <div className="form-footer">
        <button type="submit" className="button primary" aria-disabled={busy} disabled={count === 0}>
          {t("Expose the selected tools ({count})", { count })}
        </button>
        <button type="button" className="button" onClick={onCancel}>
          {t("Cancel")}
        </button>
      </div>
    </form>
  );
}

function SkippedOperations({ operations }: { operations: SkippedOperation[] }) {
  const { t } = useI18n();
  if (operations.length === 0) return null;
  return (
    <details>
      <summary>{t("Operations that cannot be tools: {count}", { count: operations.length })}</summary>
      <ul className="lines">
        {operations.map(({ method, path, reason }) => (
          <li key={`${method} ${path}`}>
            <code>
              {method} {path}
            </code>
            <span>{reason}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
