import { navigate } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { WorkspaceFilter } from "../workspaces/WorkspaceFilter";
import { InfrastructureMap } from "./InfrastructureMap";
import { describeInfrastructure } from "./infrastructure";
import { layOut } from "./layout";
import { useInfrastructure } from "./useInfrastructure";

export function InfrastructurePage({ workspace }: { workspace?: string }) {
  const { t } = useI18n();
  const { sources, error } = useInfrastructure();
  const layout = sources && layOut(describeInfrastructure(sources, workspace));
  return (
    <>
      <PageHeader title={t("Infrastructure")}>
        <WorkspaceFilter
          value={workspace}
          names={Object.keys(sources?.services ?? {})}
          onChange={(name) => navigate({ page: "infrastructure", workspace: name })}
        />
      </PageHeader>
      {error && <ErrorNotice error={error} />}
      {!sources && !error && <Loading />}
      {layout && (
        <>
          <InfrastructureMap layout={layout} />
          {layout.dense && (
            <p className="hint">
              {t(
                "This map is summed up: choose a workspace to see all of it. The gateways without cluster serve every workspace.",
              )}
            </p>
          )}
          <p className="hint">
            {t(
              "The gateways report the answers of the last two minutes and the health checks. A service shows the last 5xx status that they saw.",
            )}
          </p>
          <p className="hint">
            {t(
              "A consumer appears for 5 minutes after an authenticated request: HTTP has no lasting connection.",
            )}
          </p>
        </>
      )}
    </>
  );
}
