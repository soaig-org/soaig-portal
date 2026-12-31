import { useI18n } from "../i18n";
import { ErrorNotice } from "../ui/Feedback";
import { useSubmit } from "../ui/useSubmit";

interface CreateAuthorityProps {
  label?: string;
  /** What it changes. */
  help: string;
  onCreate(): Promise<void>;
}

/** The first step: nothing is signed without an authority. */
export function CreateAuthority({ label, help, onCreate }: CreateAuthorityProps) {
  const { t } = useI18n();
  const { onSubmit, error, busy } = useSubmit(onCreate);
  return (
    <form className="small-form" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <button type="submit" className="button" aria-disabled={busy}>
        {label ?? t("Create the authority")}
      </button>
      <p className="hint">{help}</p>
    </form>
  );
}
