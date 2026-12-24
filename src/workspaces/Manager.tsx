import type { Workspace } from "../api/types";
import { useI18n } from "../i18n";
import { Icon } from "../ui/Icon";
import { fullName } from "../users/profile";

/** Who to ask about a workspace, with a link that opens a message to them. */
export function Manager({ workspace: { manager, manager_profile = {} } }: { workspace: Workspace }) {
  const { t } = useI18n();
  if (!manager) return t("Nobody");
  const name = fullName(manager_profile) || manager;
  const label = t("Send an email to {name}", { name });
  return (
    <span className="manager">
      {name}
      {manager_profile.email && (
        <a className="icon-button" href={mailto(manager_profile.email)} aria-label={label} title={label}>
          <Icon name="email" />
        </a>
      )}
    </span>
  );
}

/** Encoded, or an address could add recipients or a text to the message. */
const mailto = (address: string) => `mailto:${address.split("@").map(encodeURIComponent).join("@")}`;
