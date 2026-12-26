import { type ReactNode, useState } from "react";
import { useApi } from "../api/session";
import type { Challenge } from "../api/types";
import { useI18n } from "../i18n";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice } from "../ui/Feedback";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { AuthenticatorSetup } from "./AuthenticatorSetup";
import { CodeField } from "./CodeField";
import { RecoveryCodes } from "./RecoveryCodes";

interface AuthenticatorDialogProps {
  title: string;
  onClose(): void;
}

/** Adds an application, or replaces the previous one: the password, a first code, then the recovery codes. */
export function AuthenticatorDialog({ title, onClose }: AuthenticatorDialogProps) {
  const { t } = useI18n();
  const [challenge, setChallenge] = useState<Challenge>();
  const [codes, setCodes] = useState<string[]>();
  const step = codes ? "recovery-codes" : (challenge?.challenge ?? "password");

  return (
    // A window for each step: opening it puts the focus inside, where the previous button is gone.
    <Dialog
      key={step}
      title={codes ? t("Save your recovery codes") : title}
      onClose={onClose}
      closesOutside={false}
    >
      {codes && <RecoveryCodes codes={codes} onSaved={onClose} />}
      {!codes && challenge && <FirstCodeForm challenge={challenge} onDone={setCodes} onClose={onClose} />}
      {!codes && !challenge && <PasswordStep onDone={setChallenge} onClose={onClose} />}
    </Dialog>
  );
}

interface StepProps<Result> {
  onDone(result: Result): void;
  onClose(): void;
}

function PasswordStep({ onDone, onClose }: StepProps<Challenge>) {
  const { t } = useI18n();
  const api = useApi();
  const [password, setPassword] = useState("");
  return (
    <StepForm run={async () => onDone(await api.beginAuthenticator(password))} onClose={onClose}>
      <TextField
        label={t("Current password")}
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={setPassword}
      />
    </StepForm>
  );
}

function FirstCodeForm({ challenge, onDone, onClose }: StepProps<string[]> & { challenge: Challenge }) {
  const api = useApi();
  const [code, setCode] = useState("");
  const finish = async () => onDone(await api.finishAuthenticator(challenge.challenge, code));
  return (
    <StepForm run={finish} onClose={onClose}>
      {challenge.setup && <AuthenticatorSetup {...challenge.setup} />}
      <CodeField value={code} onChange={setCode} />
    </StepForm>
  );
}

interface StepFormProps {
  run(): Promise<void>;
  onClose(): void;
  children: ReactNode;
}

function StepForm({ run, onClose, children }: StepFormProps) {
  const { t } = useI18n();
  const { onSubmit, error, busy } = useSubmit(run);
  return (
    <form className="small-form" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      {children}
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t("Cancel")}
        </button>
        <button type="submit" className="button primary" aria-disabled={busy}>
          {t("Continue")}
        </button>
      </div>
    </form>
  );
}
