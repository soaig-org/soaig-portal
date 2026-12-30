import { type ReactNode, useEffect, useRef, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { KINDS } from "../api/types";
import { useHasCosts } from "../costs/useCosts";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { MissingBanner } from "../marketplace/MissingBanner";
import { KIND_DESCRIPTIONS } from "../objects/kinds";
import { Icon, type IconName } from "../ui/Icon";
import { useEscape } from "../ui/useEscape";
import { WorkspaceOptions } from "../workspaces/WorkspaceOptions";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { TypeBadge } from "../workspaces/WorkspaceType";
import { CommandPalette } from "./CommandPalette";
import { LeaveDialog } from "./LeaveDialog";
import { ReleaseBanner } from "./ReleaseBanner";
import { Link, navigate, type Route, useRoute } from "./router";
import { TopBar } from "./TopBar";
import { useNarrowMenu } from "./useNarrowMenu";

/** The frame around every page: navigation, workspace, and version of the control plane. */
export function Shell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const [narrow, setNarrow] = useNarrowMenu();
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
    <div className="shell" data-narrow={narrow}>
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
        <div className="menu-tools">
          <button
            type="button"
            className="palette-button"
            title={narrow ? t("Go to…") : undefined}
            onClick={() => setPaletteOpen(true)}
          >
            <Icon name="search" /> {t("Go to…")} <kbd>{isMac() ? "⌘K" : "Ctrl K"}</kbd>
          </button>
          <MenuSizeButton narrow={narrow} onChange={setNarrow} />
        </div>
        <Navigation open={menuOpen} narrow={narrow} onNavigate={() => setMenuOpen(false)} />
        <Version />
      </div>
      {/* On a small screen, the menu would hide what gets the focus. */}
      <main id="content" tabIndex={-1} onFocus={() => setMenuOpen(false)}>
        <MissingBanner />
        <ReleaseBanner />
        {children}
      </main>
      <LeaveDialog />
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}

const isMac = () => navigator.userAgent.includes("Mac");

function MenuSizeButton({ narrow, onChange }: { narrow: boolean; onChange(narrow: boolean): void }) {
  const { t } = useI18n();
  const label = t(narrow ? "Widen the menu" : "Reduce the menu");
  return (
    <button
      type="button"
      className="menu-size"
      aria-label={label}
      title={label}
      onClick={() => onChange(!narrow)}
    >
      <Icon name={narrow ? "widenMenu" : "narrowMenu"} />
    </button>
  );
}

const SECURITY_PAGES: Route["page"][] = ["security", "route-security", "bans"];
const USER_PAGES: Route["page"][] = ["users", "user", "new-user", "sign-up", "second-factor", "group"];

interface NavigationProps {
  open: boolean;
  /** Only the icons show: each one says its name under the pointer. */
  narrow: boolean;
  onNavigate(): void;
}

function Navigation({ open, narrow, onNavigate }: NavigationProps) {
  const { t } = useI18n();
  const route = useRoute();
  const { current: workspace } = useWorkspaces();
  const { administrator } = useAccount();
  const hasCosts = useHasCosts();
  const { gateways } = useFleet();
  const hasVersion = gateways !== undefined;
  const menu = useRef<HTMLElement>(null);

  // A low window hides the end of the menu, but never the entry of the current page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each of them moves this entry.
  useEffect(() => {
    menu.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }, [route, open, narrow, hasCosts, hasVersion]);

  const item = (to: Route, icon: IconName, label: string, active: boolean) => (
    <li key={label}>
      <Link
        to={to}
        aria-current={active ? "page" : undefined}
        title={narrow ? t(label) : undefined}
        onClick={onNavigate}
      >
        <Icon name={icon} /> {t(label)}
      </Link>
    </li>
  );

  return (
    <nav ref={menu} aria-label={t("Main")}>
      <ul>
        {item({ page: "fleet" }, "fleet", "Fleet", route.page === "fleet" || route.page === "gateway")}
        {item(
          { page: "infrastructure" },
          "infrastructure",
          "Infrastructure",
          route.page === "infrastructure",
        )}
        {item(
          { page: "clusters" },
          "clusters",
          "Clusters",
          route.page === "clusters" || route.page === "cluster",
        )}
        {item({ page: "security" }, "security", "Security", SECURITY_PAGES.includes(route.page))}
        {item({ page: "quotas" }, "quotas", "Token budgets", route.page === "quotas")}
        {(hasCosts || route.page === "costs") &&
          item({ page: "costs" }, "costs", "Costs", route.page === "costs")}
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
          route.page === "configuration" || route.page === "compare",
        )}
      </ul>
      <ul className="administration">
        {administrator && item({ page: "users" }, "users", "Users", USER_PAGES.includes(route.page))}
        {administrator && item({ page: "alerts" }, "email", "Email alerts", route.page === "alerts")}
        {item({ page: "marketplace" }, "marketplace", "Marketplace", route.page === "marketplace")}
        {administrator &&
          item({ page: "settings" }, "settings", "System settings", route.page === "settings")}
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
    else if (route.page === "compare") {
      // The one that was compared may become the current one: they change places.
      const other = route.other === workspace ? route.workspace : route.other;
      navigate({ page: "compare", workspace, other });
    } else if (route.page === "workspace") navigate({ page: "workspace", workspace, tab: route.tab });
    else navigate({ page: "list", workspace, kind: "kind" in route ? route.kind : "services" });
  };
  return (
    <div className="workspace">
      <label htmlFor="workspace">
        <Icon name="workspaces" /> {t("Workspace")}
      </label>
      <TypeBadge type={workspaces.find(({ name }) => name === current)?.type} />
      <Link
        to={{ page: "workspaces" }}
        title={t("Manage the workspaces")}
        aria-label={t("Manage the workspaces")}
      >
        <Icon name="settings" />
      </Link>
      <select id="workspace" title={current} value={current} onChange={(e) => change(e.target.value)}>
        {!names.includes(current) && <option>{current}</option>}
        <WorkspaceOptions names={names} />
      </select>
    </div>
  );
}

function Version() {
  const { t } = useI18n();
  const { gateways } = useFleet();
  if (!gateways) return null;
  return (
    <footer className="version" title={gateways.control_plane_version}>
      <span>{t("Control plane")}</span> <strong>{gateways.control_plane_version}</strong>
    </footer>
  );
}
