import type { StoredObject } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { Notice } from "../ui/Feedback";
import { idleBans } from "./security";

/** Warns about the plugins that seem to protect, and cannot ban anybody. */
export function IdleBans({ plugins }: { plugins: StoredObject[] }) {
  const { t } = useI18n();
  const idle = idleBans(plugins);
  if (idle.length === 0) return null;
  return (
    <Notice tone="warning" title={t("These plugins ban nobody")}>
      <p>
        {t(
          "They count what other plugins refuse. On the same routes, turn on waf in the mode “block”, or a limit by address if “refusals” has a number.",
        )}
      </p>
      <ul>
        {idle.map(({ id, workspace, name }) => (
          <li key={id}>
            <Link to={{ page: "edit", workspace, kind: "plugins", name }}>
              {workspace}/{name}
            </Link>
          </li>
        ))}
      </ul>
    </Notice>
  );
}
