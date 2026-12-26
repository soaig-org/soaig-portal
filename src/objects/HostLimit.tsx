import { useI18n } from "../i18n";
import { useWorkspaceHosts } from "../workspaces/WorkspacesProvider";

/** Tells the author of a route which hosts an administrator gave to the workspace. */
export function HostLimit({ workspace }: { workspace: string }) {
  const { t } = useI18n();
  const hosts = useWorkspaceHosts(workspace);
  if (!hosts) return null;
  return (
    <p className="hint">
      {hosts.length > 0
        ? t("This workspace serves these domains: {hosts}. A route without host answers on all of them.", {
            hosts: hosts.join(", "),
          })
        : t("An administrator gave no domain to this workspace: it cannot have a route.")}
    </p>
  );
}
