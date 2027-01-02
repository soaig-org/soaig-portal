import { AccountPage } from "../account/AccountPage";
import { AccountProvider, useAccount } from "../account/AccountProvider";
import { AlertsPage } from "../alerts/AlertsPage";
import { SessionProvider, useSession } from "../api/session";
import { AuditPage } from "../audit/AuditPage";
import { ClusterPage } from "../clusters/ClusterPage";
import { ClustersPage } from "../clusters/ClustersPage";
import { ComparePage } from "../configuration/ComparePage";
import { ConfigurationPage } from "../configuration/ConfigurationPage";
import { CostsPage } from "../costs/CostsPage";
import { FleetPage } from "../fleet/FleetPage";
import { FleetProvider } from "../fleet/FleetProvider";
import { GatewayPage } from "../fleet/GatewayPage";
import { NewGatewayPage } from "../fleet/NewGatewayPage";
import { GroupPage } from "../groups/GroupPage";
import { I18nProvider, useI18n } from "../i18n";
import { InfrastructurePage } from "../infrastructure/InfrastructurePage";
import { MarketplacePage } from "../marketplace/MarketplacePage";
import { McpPage } from "../mcp/McpPage";
import { EditPage } from "../objects/EditPage";
import { ListPage } from "../objects/ListPage";
import { NewPage } from "../objects/NewPage";
import { GatewayPluginsProvider } from "../plugins/GatewayPlugins";
import { PublishPage } from "../publish/PublishPage";
import { QuotasPage } from "../quotas/QuotasPage";
import { SecondFactorPage } from "../secondFactor/SecondFactorPage";
import { BansPage } from "../security/BansPage";
import { RouteSecurityPage } from "../security/RouteSecurityPage";
import { SecurityPage } from "../security/SecurityPage";
import { SettingsPage } from "../settings/SettingsPage";
import { SignUpPage } from "../signUp/SignUpPage";
import { PageActionsProvider } from "../ui/PageActions";
import { PageHeader } from "../ui/PageHeader";
import { ToastProvider } from "../ui/Toast";
import { NewUserPage } from "../users/NewUserPage";
import { UserPage } from "../users/UserPage";
import { UsersPage } from "../users/UsersPage";
import { WorkspacePage } from "../workspaces/WorkspacePage";
import { WorkspacesPage } from "../workspaces/WorkspacesPage";
import { WorkspacesProvider } from "../workspaces/WorkspacesProvider";
import { Link, pageOf, type Route, useRoute } from "./router";
import { Shell } from "./Shell";
import { SignInPage } from "./SignInPage";
import { useArrival } from "./useArrival";

export function App() {
  return (
    <I18nProvider>
      <SessionProvider>
        <Portal />
      </SessionProvider>
    </I18nProvider>
  );
}

function Portal() {
  const { api } = useSession();
  const route = useRoute();
  if (!api) return <SignInPage />;
  return (
    <AccountProvider>
      <WorkspacesProvider>
        <FleetProvider>
          <GatewayPluginsProvider>
            <ToastProvider>
              <Shell>
                <PageActionsProvider>
                  <CurrentPage route={route} />
                </PageActionsProvider>
              </Shell>
            </ToastProvider>
          </GatewayPluginsProvider>
        </FleetProvider>
      </WorkspacesProvider>
    </AccountProvider>
  );
}

function CurrentPage({ route }: { route: Route }) {
  const key = keyOf(route);
  useArrival(key);
  return <Page key={key} route={route} />;
}

/**
 * Gives each address a fresh page, without the state of the previous one. The pages with a filter
 * stay the same when it changes, so that the choice keeps the focus. Those with tabs do too, so that
 * the first tab keeps what is not saved.
 */
function keyOf(route: Route): string {
  if (
    ["fleet", "infrastructure", "security", "bans", "quotas", "costs", "settings", "compare"].includes(
      route.page,
    )
  )
    return route.page;
  return pageOf(route);
}

/** Their menu entries and buttons are hidden from the others, who may still have the address. */
function needsAdministrator(route: Route): boolean {
  return (
    [
      "new-gateway",
      "users",
      "new-user",
      "user",
      "sign-up",
      "second-factor",
      "group",
      "alerts",
      "settings",
    ].includes(route.page) ||
    (route.page === "cluster" && !route.name)
  );
}

function Page({ route }: { route: Route }) {
  const { administrator } = useAccount();
  if (!administrator && needsAdministrator(route)) return <AdministratorsOnly />;
  switch (route.page) {
    case "fleet":
      return <FleetPage cluster={route.cluster} tab={route.tab} />;
    case "infrastructure":
      return <InfrastructurePage workspace={route.workspace} />;
    case "security":
      return <SecurityPage workspace={route.workspace} />;
    case "bans":
      return <BansPage workspace={route.workspace} />;
    case "route-security":
      return <RouteSecurityPage workspace={route.workspace} route={route.route} />;
    case "quotas":
      return <QuotasPage workspace={route.workspace} />;
    case "costs":
      return <CostsPage workspace={route.workspace} month={route.month} />;
    case "gateway":
      return <GatewayPage name={route.name} />;
    case "new-gateway":
      return <NewGatewayPage />;
    case "workspaces":
      return <WorkspacesPage />;
    case "workspace":
      return <WorkspacePage name={route.workspace} tab={route.tab} plugin={route.plugin} />;
    case "alerts":
      return <AlertsPage />;
    case "marketplace":
      return <MarketplacePage />;
    case "settings":
      return <SettingsPage gateway={route.gateway} />;
    case "account":
      return <AccountPage />;
    case "users":
      return <UsersPage />;
    case "new-user":
      return <NewUserPage />;
    case "sign-up":
      return <SignUpPage />;
    case "second-factor":
      return <SecondFactorPage />;
    case "user":
      return <UserPage name={route.name} tab={route.tab} />;
    case "group":
      return <GroupPage name={route.name} />;
    case "clusters":
      return <ClustersPage />;
    case "cluster":
      return <ClusterPage name={route.name} />;
    case "audit":
      return <AuditPage filter={route.filter} />;
    case "configuration":
      return <ConfigurationPage workspace={route.workspace} />;
    case "compare":
      return <ComparePage workspace={route.workspace} other={route.other} />;
    case "publish":
      return <PublishPage workspace={route.workspace} />;
    case "list":
      return <ListPage workspace={route.workspace} kind={route.kind} />;
    case "new":
      return <NewPage workspace={route.workspace} kind={route.kind} preset={route.preset} />;
    case "edit":
      return (
        <EditPage
          workspace={route.workspace}
          kind={route.kind}
          name={route.name}
          tab={route.tab}
          plugin={route.plugin}
        />
      );
    case "mcp":
      return <McpPage workspace={route.workspace} service={route.service} />;
    case "not-found":
      return <NotFoundPage />;
  }
}

function NotFoundPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("This page does not exist")} />
      <Link to={{ page: "fleet" }} className="button">
        {t("Go to the fleet")}
      </Link>
    </>
  );
}

function AdministratorsOnly() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("Only an administrator may do this.")} />
      <Link to={{ page: "fleet" }} className="button">
        {t("Go to the fleet")}
      </Link>
    </>
  );
}
