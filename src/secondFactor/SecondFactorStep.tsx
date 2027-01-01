import { type RefObject, useEffect, useRef, useState } from "react";
import { createAdminApi } from "../api/client";
import { useSession } from "../api/session";
import type { Challenge, OpenedSession } from "../api/types";
import { useDoorTitle } from "../app/useDoorTitle";
import { useI18n } from "../i18n";
import { ErrorNotice } from "../ui/Feedback";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { AuthenticatorSetup } from "./AuthenticatorSetup";
import { CodeField } from "./CodeField";
import { RecoveryCodes } from "./RecoveryCodes";

interface SecondFactorStepProps {
  challenge: Challenge;
  /** Goes back to the password, which also sends another email. */
  onRestart(): void;
}

/** What comes after the password, when an administrator requires a second factor. */
export function SecondFactorStep({ challenge, onRestart }: SecondFactorStepProps) {
  const { signIn } = useSession();
  const [opened, setOpened] = useState<OpenedSession>();

  // The recovery codes come first: entering the portal would lose them.
  const enter = async (session: OpenedSession) =>
    session.recovery_codes ? setOpened(session) : signIn(session.token);

  if (opened?.recovery_codes)
    return <NewRecoveryCodes codes={opened.recovery_codes} onSaved={() => signIn(opened.token)} />;
  return <ChallengeForm challenge={challenge} onRestart={onRestart} onOpened={enter} />;
}

/** Each step replaces the one that had the focus: without this, the keyboard would start from the top again. */
function useFocusOnArrival<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => ref.current?.focus(), []);
  return ref;
}

function NewRecoveryCodes({ codes, onSaved }: { codes: string[]; onSaved(): Promise<void> }) {
  const { t } = useI18n();
  const [error, setError] = useState<Error>();
  const title = t("Save your recovery codes");
  useDoorTitle(title);
  const heading = useFocusOnArrival<HTMLHeadingElement>();
  return (
    <>
      <h2 ref={heading} tabIndex={-1}>
        {title}
      </h2>
      {error && <ErrorNotice error={error} />}
      <RecoveryCodes codes={codes} onSaved={() => onSaved().catch(setError)} />
    </>
  );
}

function ChallengeForm({
  challenge: { challenge, method, sent_to, setup },
  onRestart,
  onOpened,
}: SecondFactorStepProps & { onOpened(session: OpenedSession): Promise<void> }) {
  const { t } = useI18n();
  const title = setup ? t("Add an authenticator application") : t("Confirm that it is you");
  useDoorTitle(title);
  // The application to add is read first. Otherwise, there is only a code to type.
  const heading = useFocusOnArrival<HTMLHeadingElement>();
  const field = useFocusOnArrival<HTMLInputElement>();
  const [code, setCode] = useState("");
  const [hasLostPhone, setHasLostPhone] = useState(false);
  const { onSubmit, error, busy } = useSubmit(async () =>
    onOpened(await createAdminApi().answerChallenge(challenge, code)),
  );

  const switchCode = () => {
    setHasLostPhone(!hasLostPhone);
    setCode("");
  };

  return (
    <>
      <form onSubmit={onSubmit}>
        <h2 ref={setup && heading} tabIndex={-1}>
          {title}
        </h2>
        {error && <ErrorNotice error={error} />}
        {setup && <AuthenticatorSetup {...setup} />}
        {method === "email" && (
          <p>{t("We sent a code to {address}. It works for ten minutes.", { address: sent_to ?? "" })}</p>
        )}
        {method === "app" && !setup && !hasLostPhone && <p>{t("Open your authenticator application.")}</p>}
        {hasLostPhone ? (
          <TextField
            label={t("Recovery code")}
            autoComplete="off"
            autoCapitalize="characters"
            required
            value={code}
            onChange={setCode}
          />
        ) : (
          <CodeField ref={setup ? undefined : field} value={code} onChange={setCode} />
        )}
        <button type="submit" className="button primary" aria-disabled={busy}>
          {t("Continue")}
        </button>
      </form>
      {method === "app" && !setup && (
        <button type="button" className="link" onClick={switchCode}>
          {hasLostPhone ? t("Use the application") : t("Use a recovery code")}
        </button>
      )}
      <button type="button" className="link" onClick={onRestart}>
        {t("Start again")}
      </button>
    </>
  );
}
