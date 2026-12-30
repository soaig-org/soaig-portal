import { type KeyboardEvent, useEffect, useId, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import { KINDS } from "../api/types";
import { useResource } from "../api/useResource";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { KIND_DESCRIPTIONS } from "../objects/kinds";
import { Dialog } from "../ui/Dialog";
import { Icon, type IconName } from "../ui/Icon";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { navigate, type Route, urlOf } from "./router";

interface Command {
  label: string;
  /** Where it leads, in words. */
  context?: string;
  icon: IconName;
  to: Route;
}

const MOST_SHOWN = 12;

/** Goes to any page or object, or starts creating one, from the keyboard. */
export function CommandPalette({ onClose }: { onClose(): void }) {
  const { t } = useI18n();
  const commands = useCommands();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(0);
  const listId = useId();

  const words = search.toLowerCase().split(/\s+/);
  const found = commands
    .filter(({ label, context = "" }) => {
      const text = `${label} ${context}`.toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .slice(0, MOST_SHOWN);

  // On a small screen or with a large zoom, the list is taller than the window.
  useEffect(() => {
    document.getElementById(`${listId}-${selected}`)?.scrollIntoView({ block: "nearest" });
  }, [listId, selected]);

  const run = ({ to }: Command) => {
    onClose();
    navigate(to);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const command = found[selected];
    if (step && found.length > 0) {
      event.preventDefault();
      setSelected((selected + step + found.length) % found.length);
    } else if (event.key === "Enter" && command) {
      event.preventDefault();
      run(command);
    }
  };

  return (
    <Dialog title={t("Go to…")} onClose={onClose}>
      <input
        type="text"
        role="combobox"
        aria-label={t("Search a page, an object or an action")}
        placeholder={t("Search a page, an object or an action")}
        aria-expanded={found.length > 0}
        aria-controls={listId}
        aria-activedescendant={found[selected] && `${listId}-${selected}`}
        autoComplete="off"
        spellCheck={false}
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setSelected(0);
        }}
        onKeyDown={onKeyDown}
      />
      <div id={listId} role="listbox" aria-label={t("Results")} className="results">
        {found.map((command, index) => (
          // biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard is handled by the input
          <div
            key={urlOf(command.to)}
            id={`${listId}-${index}`}
            role="option"
            tabIndex={-1}
            aria-selected={index === selected}
            onClick={() => run(command)}
          >
            <Icon name={command.icon} /> {command.label}
            {command.context && <small>{command.context}</small>}
          </div>
        ))}
      </div>
      <p className="hint" role="status">
        {found.length === 0 && t("Nothing matches “{search}”.", { search })}
      </p>
    </Dialog>
  );
}

function useCommands(): Command[] {
  const { t } = useI18n();
  const api = useApi();
  const { gateways } = useFleet();
  const { administrator, mayEdit } = useAccount();
  const { workspaces = [], current: workspace } = useWorkspaces();
  const { data: objects = [] } = useResource(workspace, () =>
    Promise.all(KINDS.map(async (kind) => ({ kind, items: await api.list(workspace, kind) }))),
  );

  return [
    { label: t("Fleet"), icon: "fleet", to: { page: "fleet" } },
    { label: t("Infrastructure"), icon: "infrastructure", to: { page: "infrastructure" } },
    { label: t("Clusters"), icon: "clusters", to: { page: "clusters" } },
    { label: t("Security"), icon: "security", to: { page: "security" } },
    { label: t("Token budgets"), icon: "quotas", to: { page: "quotas" } },
    { label: t("Costs"), icon: "costs", to: { page: "costs" } },
    ...KINDS.map((kind): Command => {
      const { title, icon } = KIND_DESCRIPTIONS[kind];
      return { label: t(title), icon, to: { page: "list", workspace, kind } };
    }),
    { label: t("Configuration"), icon: "configuration", to: { page: "configuration", workspace } },
    {
      label: t("Compare two workspaces"),
      icon: "configuration",
      to: { page: "compare", workspace },
    },
    { label: t("Workspaces"), icon: "workspaces", to: { page: "workspaces" } },
    { label: t("Marketplace"), icon: "marketplace", to: { page: "marketplace" } },
    { label: t("Audit log"), icon: "audit", to: { page: "audit" } },
    ...(administrator
      ? ([
          { label: t("Users"), icon: "users", to: { page: "users" } },
          { label: t("Email alerts"), icon: "email", to: { page: "alerts" } },
          { label: t("System settings"), icon: "settings", to: { page: "settings" } },
        ] as const)
      : []),
    { label: t("My account"), icon: "consumers", to: { page: "account" } },
    ...(mayEdit(workspace) ? KINDS : []).map((kind): Command => {
      return { label: t(KIND_DESCRIPTIONS[kind].create), icon: "plus", to: { page: "new", workspace, kind } };
    }),
    ...objects.flatMap(({ kind, items }) =>
      items.map(({ name }): Command => {
        const { title, icon } = KIND_DESCRIPTIONS[kind];
        return { label: name, context: t(title), icon, to: { page: "edit", workspace, kind, name } };
      }),
    ),
    ...(gateways?.items ?? []).map(({ name }): Command => {
      return { label: name, context: t("Gateways"), icon: "fleet", to: { page: "gateway", name } };
    }),
    ...workspaces
      .filter(({ name }) => name !== workspace)
      .map(({ name }): Command => {
        const to: Route = { page: "list", workspace: name, kind: "services" };
        return { label: name, context: t("Workspace"), icon: "workspaces", to };
      }),
  ];
}
