import { AccountPage } from "../account/AccountPage";
import { AccountProvider } from "../account/AccountProvider";
import { SessionProvider, useSession } from "../api/session";
import { AuditPage } from "../audit/AuditPage";
import { ConfigurationPage } from "../configuration/ConfigurationPage";
import { FleetPage } from "../fleet/FleetPage";
import { FleetProvider } from "../fleet/FleetProvider";
import { GatewayPage } from "../fleet/GatewayPage";
import { I18nProvider, useI18n } from "../i18n";
import { EditPage } from "../objects/EditPage";
import { ListPage } from "../objects/ListPage";
import { NewPage } from "../objects/NewPage";
import { PageHeader } from "../ui/PageHeader";
import { ToastProvider } from "../ui/Toast";
import { NewUserPage } from "../users/NewUserPage";
import { UserPage } from "../users/UserPage";
import { UsersPage } from "../users/UsersPage";
import { WorkspacesPage } from "../workspaces/WorkspacesPage";
import { WorkspacesProvider } from "../workspaces/WorkspacesProvider";
import { Link, type Route, urlOf, useRoute } from "./router";
import { Shell } from "./Shell";
import { SignInPage } from "./SignInPage";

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
          <ToastProvider>
            <Shell>
              {/* The key gives each address a fresh page, without the state of the previous one. */}
              <Page key={urlOf(route)} route={route} />
            </Shell>
          </ToastProvider>
        </FleetProvider>
      </WorkspacesProvider>
    </AccountProvider>
  );
}

function Page({ route }: { route: Route }) {
  switch (route.page) {
    case "fleet":
      return <FleetPage />;
    case "gateway":
      return <GatewayPage name={route.name} />;
    case "workspaces":
      return <WorkspacesPage />;
    case "account":
      return <AccountPage />;
    case "users":
      return <UsersPage />;
    case "new-user":
      return <NewUserPage />;
    case "user":
      return <UserPage name={route.name} />;
    case "audit":
      return <AuditPage filter={route.filter} />;
    case "configuration":
      return <ConfigurationPage workspace={route.workspace} />;
    case "list":
      return <ListPage workspace={route.workspace} kind={route.kind} />;
    case "new":
      return <NewPage workspace={route.workspace} kind={route.kind} preset={route.preset} />;
    case "edit":
      return <EditPage workspace={route.workspace} kind={route.kind} name={route.name} />;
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
