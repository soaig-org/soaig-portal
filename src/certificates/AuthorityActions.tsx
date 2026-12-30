import { useState } from "react";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { Expiry } from "./Expiry";

interface AuthorityAction {
  label: string;
  /** The question before it runs. */
  title: string;
  consequence: string;
  /** "Delete" by default, translated. */
  confirm?: string;
  run(): Promise<unknown>;
}

interface AuthorityActionsProps {
  /** Of the workspace. */
  name: string;
  notAfter: string;
  actions: AuthorityAction[];
  onChanged(): void;
}

/** What an administrator may do with an authority itself. */
export function AuthorityActions({ name, notAfter, actions, onChanged }: AuthorityActionsProps) {
  const { t } = useI18n();
  const [wanted, setWanted] = useState<AuthorityAction>();
  const close = () => setWanted(undefined);
  return (
    <>
      <p className="hint">
        {t("The authority of this workspace expires on")} <Expiry notAfter={notAfter} />
      </p>
      <div className="actions">
        {actions.map((action) => (
          <button key={action.label} type="button" className="button small" onClick={() => setWanted(action)}>
            {action.label}
          </button>
        ))}
      </div>
      {wanted && (
        <DeleteDialog
          name={name}
          title={wanted.title}
          action={wanted.confirm}
          saysWhy
          consequence={wanted.consequence}
          onDelete={async () => {
            await wanted.run();
            close();
            onChanged();
          }}
          onClose={close}
        />
      )}
    </>
  );
}
