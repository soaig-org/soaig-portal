import { type ReactNode, useEffect, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useSession } from "../api/session";
import { KINDS } from "../api/types";
import { useFleet } from "../fleet/FleetProvider";
import { LANGUAGES, type Language, useI18n } from "../i18n";
import { KIND_DESCRIPTIONS } from "../objects/kinds";
import { Icon, type IconName } from "../ui/Icon";
import logo from "../ui/soaig-logo-dark.svg";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { CommandPalette } from "./CommandPalette";
import { Link, navigate, type Route, useRoute } from "./router";
import { applyTheme, savedTheme, THEMES, type Theme } from "./theme";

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

  return (
    <div className="shell">
      <a className="skip-link" href="#content">
        {t("Skip to the content")}
      </a>
      <header className="sidebar" data-open={menuOpen}>
        <div className="brand">
          <Link to={{ page: "fleet" }}>
            <img src={logo} alt="" /> Soaig
          </Link>
          <button
            type="button"
            className="menu-button"
            aria-label={t("Menu")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name="menu" />
          </button>
        </div>
        <button type="button" className="palette-button" onClick={() => setPaletteOpen(true)}>
          <Icon name="search" /> {t("Go to…")} <kbd>{isMac() ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <Navigation onNavigate={() => setMenuOpen(false)} />
        <ConfigurationState />
        <Preferences />
      </header>
      <main id="content" tabIndex={-1}>
        {children}
      </main>
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}

const isMac = () => navigator.userAgent.includes("Mac");

const USER_PAGES: Route["page"][] = ["users", "user", "new-user", "group"];

function Navigation({ onNavigate }: { onNavigate(): void }) {
  const { t } = useI18n();
  const route = useRoute();
  const { current: workspace } = useWorkspaces();
  const { administrator } = useAccount();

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
        {item(
          { page: "security" },
          "security",
          "Security",
          route.page === "security" || route.page === "route-security",
        )}
        {item({ page: "quotas" }, "quotas", "Quotas", route.page === "quotas")}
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
    else navigate({ page: "list", workspace, kind: "kind" in route ? route.kind : "services" });
  };
  return (
    <div className="workspace">
      <label htmlFor="workspace">{t("Workspace")}</label>
      <Link to={{ page: "workspaces" }}>{t("Manage")}</Link>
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
  const { t } = useI18n();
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
          ? t(error.message)
          : t("Gateways synchronized: {updated}/{online}", {
              updated: updated.length,
              online: online.length,
            })}
      </span>
    </div>
  );
}

const THEME_LABELS: Record<Theme, string> = {
  system: "System theme",
  light: "Light theme",
  dark: "Dark theme",
};

function Preferences() {
  const { t, language, setLanguage } = useI18n();
  const { signOut } = useSession();
  const { name } = useAccount();
  const [theme, setTheme] = useState(savedTheme);
  return (
    <div className="preferences">
      <select
        aria-label={t("Language")}
        value={language}
        onChange={(e) => setLanguage(e.target.value as Language)}
      >
        {Object.entries(LANGUAGES).map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </select>
      <select
        aria-label={t("Theme")}
        value={theme}
        onChange={(e) => {
          const next = e.target.value as Theme;
          applyTheme(next);
          setTheme(next);
        }}
      >
        {THEMES.map((option) => (
          <option key={option} value={option}>
            {t(THEME_LABELS[option])}
          </option>
        ))}
      </select>
      <Link to={{ page: "account" }} aria-label={t("My account, {name}", { name })}>
        {name}
      </Link>
      <button type="button" onClick={signOut}>
        {t("Sign out")}
      </button>
    </div>
  );
}
