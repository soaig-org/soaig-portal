import { useI18n } from "../i18n";
import { Dialog } from "../ui/Dialog";
import { useLeaving } from "./leaving";

/** Asks whether to lose the changes of the page, when something leads out of it. */
export function LeaveDialog() {
  const { t } = useI18n();
  const leaving = useLeaving();
  if (!leaving) return null;
  return (
    <Dialog title={t("Leave without saving?")} onClose={leaving.stay}>
      <p>{t("Your changes on this page will be lost.")}</p>
      <div className="actions">
        <button type="button" className="button" onClick={leaving.stay}>
          {t("Keep editing")}
        </button>
        <button type="button" className="button danger" onClick={leaving.leave}>
          {t("Leave without saving")}
        </button>
      </div>
    </Dialog>
  );
}
