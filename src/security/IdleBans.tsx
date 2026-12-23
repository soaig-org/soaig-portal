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
        {t("They count the attacks that waf refuses. Turn on waf on the same routes, in the mode “block”.")}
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
