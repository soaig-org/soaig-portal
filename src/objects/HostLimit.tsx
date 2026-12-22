import { useI18n } from "../i18n";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";

/** Tells the hosts that the routes of a workspace may name, when an administrator limited them. */
export function HostLimit({ workspace }: { workspace: string }) {
  const { t } = useI18n();
  const hosts = useWorkspaces().workspaces?.find(({ name }) => name === workspace)?.hosts;
  if (!hosts) return null;
  return (
    <p className="hint">
      {hosts.length > 0
        ? t("An administrator limits this workspace to these hosts: {hosts}. Each route must name its own.", {
            hosts: hosts.join(", "),
          })
        : t("An administrator gave no host to this workspace: it cannot have a route.")}
    </p>
  );
}
