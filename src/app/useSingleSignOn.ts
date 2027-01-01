import { useEffect, useEffectEvent, useState } from "react";
import { createAdminApi } from "../api/client";
import { useSession } from "../api/session";
import { type Proof, prepareSignIn, takeAnswer } from "../api/singleSignOn";
import type { Invitation } from "../api/types";
import { useResource } from "../api/useResource";

const REFUSED = "The identity provider refused, or did not answer. Try again.";

/** Reasons in the address, when the control plane sends the person back. */
const REASONS: Record<string, string> = {
  provider_refused: REFUSED,
  no_role: "None of your groups has a role in Soaig. Ask an administrator.",
  name_taken: "Another account already has your name. Ask an administrator.",
  expired: "The sign in took too long, or began in another tab. Try again.",
};

export interface SingleSignOn {
  /** Name of the identity provider, if the control plane has one. */
  provider?: string;
  /** What to know to create an account, when people may. */
  invitation?: Invitation;
  /** False once the control plane says that it has no administrator token. */
  hasAdminToken: boolean;
  /** Whether nobody has an account yet. */
  needsAdministrator: boolean;
  /** Whether the control plane refuses the browsers of other machines in HTTP. */
  isHttpsOnly: boolean;
  error?: Error;
  begin(): Promise<void>;
  /** Whoever comes back without any right, and may create a workspace. */
  newcomer?: Proof;
  forgetNewcomer(): void;
}

/** Signs in with the identity provider: leaves the portal, then finishes when the person comes back. */
export function useSingleSignOn(): SingleSignOn {
  const { signIn } = useSession();
  const { data: methods } = useResource("methods", () => createAdminApi().signInMethods());
  const [error, setError] = useState<Error>();
  const [newcomer, setNewcomer] = useState<Proof>();

  const finish = useEffectEvent(async () => {
    const answer = takeAnswer();
    if (!answer) return;
    if ("error" in answer) {
      setError(new Error(REASONS[answer.error] ?? REFUSED));
      return;
    }
    if (answer.isNewcomer) {
      setNewcomer(answer);
      return;
    }
    try {
      await signIn((await createAdminApi().redeemCode(answer.code, answer.verifier)).token);
    } catch (failure) {
      setError(failure as Error);
    }
  });
  useEffect(() => {
    finish();
  }, []);

  const begin = async () => location.assign(await prepareSignIn());
  return {
    provider: methods?.oidc?.name,
    invitation: methods?.sign_up ?? undefined,
    hasAdminToken: methods?.admin_token ?? true,
    needsAdministrator: methods?.first_administrator ?? false,
    isHttpsOnly: methods?.https_only ?? false,
    error,
    begin,
    newcomer,
    forgetNewcomer: () => setNewcomer(undefined),
  };
}
