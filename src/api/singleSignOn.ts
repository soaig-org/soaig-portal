const PENDING_KEY = "soaig.sign-in";

/** What this tab remembers while the person is at the identity provider. */
interface Pending {
  /** Proves that the code comes back to the tab that asked for it. */
  verifier: string;
  /** The page to open afterwards. */
  address: string;
}

/** What the control plane exchanges for a session. */
export interface Proof {
  code: string;
  verifier: string;
}

/** A newcomer has no right yet: they create their workspace with the proof. */
type Answer = (Proof & { isNewcomer: boolean }) | { error: string };

/** Prepares a sign in, and returns the address to open. */
export async function prepareSignIn(): Promise<string> {
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const pending: Pending = { verifier, address: location.pathname + location.search };
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  return `/v1/session/oidc?challenge=${base64Url(new Uint8Array(hash))}`;
}

/** Reads the answer of the identity provider in the address, once, and shows the page asked for. */
export function takeAnswer(): Answer | undefined {
  const answer = new URLSearchParams(location.hash.slice(1));
  const newcomer = answer.get("new-workspace");
  const code = newcomer ?? answer.get("code");
  const error = answer.get("error");
  if (!code && !error) return undefined;

  const pending: Partial<Pending> = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? "{}");
  sessionStorage.removeItem(PENDING_KEY);
  // The code does not stay in the history.
  history.replaceState(null, "", pending.address ?? location.pathname);

  if (error) return { error };
  return code && pending.verifier
    ? { code, verifier: pending.verifier, isNewcomer: newcomer !== null }
    : { error: "expired" };
}

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
