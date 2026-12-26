import type { ReactNode } from "react";
import { useAccount } from "../account/AccountProvider";
import { useI18n } from "../i18n";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { useSubmit } from "../ui/useSubmit";

/** The form of a setting of a workspace. Everyone who reads the workspace sees it, an administrator changes it. */
export function SettingForm({ onSave, children }: { onSave(): Promise<void>; children: ReactNode }) {
  const { t } = useI18n();
  const { administrator } = useAccount();
  const { onSubmit, onChange, error, busy } = useSubmit(onSave);
  return (
    <form className="small-form" onSubmit={onSubmit} onChange={onChange}>
      {error && <ErrorNotice error={error} />}
      {!administrator && <Notice tone="neutral">{t("Only an administrator can change this.")}</Notice>}
      <fieldset className="fields" disabled={!administrator}>
        {children}
      </fieldset>
      {administrator && (
        <button type="submit" className="button primary" aria-disabled={busy}>
          {t("Save")}
        </button>
      )}
    </form>
  );
}
