import type { JoinToken } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { CopyButton } from "../ui/CopyButton";
import { SecretDialog } from "../ui/SecretDialog";
import { useFleet } from "./FleetProvider";

const IMAGE = "ghcr.io/soaig-org/soaig-gateway";
/** Where a control plane listens to its gateways. */
const PORT = 8005;

/** Only a release has an image with its number. */
function imageOf(version = ""): string {
  return /^\d+\.\d+\.\d+$/.test(version) ? `${IMAGE}:${version}` : IMAGE;
}

function commandFor(token: string, version?: string): string {
  return [
    "docker run -d --name soaig-gateway --restart unless-stopped -p 8000:8000",
    `-e SOAIG_CONTROL_PLANE=${location.hostname}:${PORT}`,
    `-e SOAIG_JOIN_TOKEN=${token}`,
    "-v soaig-state:/var/lib/soaig",
    imageOf(version),
  ].join(" \\\n  ");
}

interface StartGatewayProps {
  created: JoinToken & { token: string };
  onClose(): void;
}

/** Shows a new token once, with the command that uses it, until the gateway is there. */
export function StartGateway({ created: { name, cluster, token }, onClose }: StartGatewayProps) {
  const { t } = useI18n();
  const { gateways } = useFleet();
  const command = commandFor(token, gateways?.control_plane_version);
  const isConnected = gateways?.items.some((gateway) => gateway.name === name && gateway.state !== "offline");

  return (
    <SecretDialog
      title={cluster ? t("Start the gateways of {cluster}", { cluster }) : t("Start this gateway")}
      secret={token}
      onClose={onClose}
    >
      <p>
        {t(
          "This command starts a gateway, on a machine that reaches the port 8005 of the control plane. Correct its address if needed.",
        )}
      </p>
      <div className="secret command">
        <code>{command}</code>
        <CopyButton text={command} />
      </div>
      {!cluster && (
        <p role="status">
          {isConnected ? (
            <Link to={{ page: "gateway", name }}>{t("{name} is connected.", { name })}</Link>
          ) : (
            t("Waiting for {name}…", { name })
          )}
        </p>
      )}
    </SecretDialog>
  );
}
