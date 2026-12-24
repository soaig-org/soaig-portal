import { type ReactNode, useEffect, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { KINDS } from "../api/types";
import { useHasCosts } from "../costs/useCosts";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { KIND_DESCRIPTIONS } from "../objects/kinds";
import { Icon, type IconName } from "../ui/Icon";
import { useEscape } from "../ui/useEscape";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { CommandPalette } from "./CommandPalette";
import { LeaveDialog } from "./LeaveDialog";
import { ReleaseBanner } from "./ReleaseBanner";
import { Link, navigate, type Route, useRoute } from "./router";
import { TopBar } from "./TopBar";

/** The frame around every page: navigation, workspace, and state of the fleet. */
export function Shell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const open = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setPaletteOpen(true);
    };
    window.addEventListener("keydown", open);
    return () => window.removeEventListener("keydown", open);
  }, []);

  useEscape(menuOpen, () => setMenuOpen(false));

  return (
    <div className="shell">
      <a className="skip-link" href="#content">
        {t("Skip to the content")}
      </a>
      <TopBar>
        <button
          type="button"
          className="menu-button"
          aria-label={t("Menu")}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Icon name="menu" />
        </button>
      </TopBar>
      <div className="sidebar" data-open={menuOpen}>
        <button type="button" className="palette-button" onClick={() => setPaletteOpen(true)}>
          <Icon name="search" /> {t("Go to…")} <kbd>{isMac() ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <Navigation onNavigate={() => setMenuOpen(false)} />
        <ConfigurationState />
      </div>
      {/* On a small screen, the menu would hide what gets the focus. */}
      <main id="content" tabIndex={-1} onFocus={() => setMenuOpen(false)}>
        <ReleaseBanner />
        {children}
      </main>
      <LeaveDialog />
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}

const isMac = () => navigator.userAgent.includes("Mac");

const SECURITY_PAGES: Route["page"][] = ["security", "route-security", "bans"];
const USER_PAGES: Route["page"][] = ["users", "user", "new-user", "group"];

function Navigation({ onNavigate }: { onNavigate(): void }) {
  const { t } = useI18n();
  const route = useRoute();
  const { current: workspace } = useWorkspaces();
  const { administrator } = useAccount();
  const hasCosts = useHasCosts();

  const item = (to: Route, icon: IconName, label: string, active: boolean) => (
    <li key={label}>
      <Link to={to} aria-current={active ? "page" : undefined} onClick={onNavigate}>
        <Icon name={icon} /> {t(label)}
      </Link>
    </li>
  );

  return (
    <nav aria-label={t("Main")}>
      <ul>
        {item({ page: "fleet" }, "fleet", "Fleet", route.page === "fleet" || route.page === "gateway")}
        {item(
          { page: "infrastructure" },
          "infrastructure",
          "Infrastructure",
          route.page === "infrastructure",
        )}
        {item({ page: "security" }, "security", "Security", SECURITY_PAGES.includes(route.page))}
        {item({ page: "quotas" }, "quotas", "Quotas", route.page === "quotas")}
        {(hasCosts || route.page === "costs") &&
          item({ page: "costs" }, "costs", "Costs", route.page === "costs")}
        {item(
          { page: "clusters" },
          "clusters",
          "Clusters",
          route.page === "clusters" || route.page === "cluster",
        )}
      </ul>
      <WorkspaceSelect />
      <ul>
        {KINDS.map((kind) => {
          const { icon, title } = KIND_DESCRIPTIONS[kind];
          return item({ page: "list", workspace, kind }, icon, title, "kind" in route && route.kind === kind);
        })}
        {item(
          { page: "configuration", workspace },
          "configuration",
          "Configuration",
          route.page === "configuration",
        )}
      </ul>
      <ul className="administration">
        {administrator && item({ page: "users" }, "users", "Users", USER_PAGES.includes(route.page))}
        {administrator && item({ page: "alerts" }, "alerts", "Email alerts", route.page === "alerts")}
        {administrator &&
          item({ page: "marketplace" }, "marketplace", "Marketplace", route.page === "marketplace")}
        {item({ page: "audit" }, "audit", "Audit log", route.page === "audit")}
      </ul>
    </nav>
  );
}

function WorkspaceSelect() {
  const { t } = useI18n();
  const route = useRoute();
  const { workspaces = [], current } = useWorkspaces();
  const names = workspaces.map(({ name }) => name);

  const change = (workspace: string) => {
    if (route.page === "configuration") navigate({ page: "configuration", workspace });
    else if (route.page === "workspace") navigate({ page: "workspace", workspace, tab: route.tab });
    else navigate({ page: "list", workspace, kind: "kind" in route ? route.kind : "services" });
  };
  return (
    <div className="workspace">
      <label htmlFor="workspace">{t("Workspace")}</label>
      <Link
        to={{ page: "workspaces" }}
        title={t("Manage the workspaces")}
        aria-label={t("Manage the workspaces")}
      >
        <Icon name="settings" />
      </Link>
      <select id="workspace" value={current} onChange={(e) => change(e.target.value)}>
        {!names.includes(current) && <option>{current}</option>}
        {names.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </div>
  );
}

/** Follows a change of configuration until every gateway runs it. */
function ConfigurationState() {
  const { t, explain } = useI18n();
  const { gateways, error } = useFleet();
  if (!gateways) return null;
  const online = gateways.items.filter(({ state }) => state !== "offline");
  const updated = online.filter(({ state }) => state === "healthy");
  const complete = !error && updated.length === online.length;
  return (
    <div className="configuration-state" data-complete={complete} role="status">
      <strong>{t("Configuration, version {version}", { version: gateways.snapshot_version })}</strong>
      <span>
        {error
          ? explain(error.message)
          : t("Gateways synchronized: {updated}/{online}", {
              updated: updated.length,
              online: online.length,
            })}
      </span>
    </div>
  );
}
