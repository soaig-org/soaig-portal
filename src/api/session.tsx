import { createContext, type ReactNode, useContext, useMemo, useState } from "react";
import { type AdminApi, createAdminApi } from "./client";

// sessionStorage: the token survives a reload, but neither the tab nor another one.
const TOKEN_KEY = "soaig.token";

interface Session {
  /** Absent until someone signs in. */
  api?: AdminApi;
  /** The token stopped being accepted. */
  expired: boolean;
  signIn(token: string): void;
  signOut(): void;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY));
  const [expired, setExpired] = useState(false);

  const session = useMemo<Session>(() => {
    const end = (isExpired: boolean) => {
      sessionStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setExpired(isExpired);
    };
    return {
      api: token ? createAdminApi(token, () => end(true)) : undefined,
      expired,
      signIn(newToken) {
        sessionStorage.setItem(TOKEN_KEY, newToken);
        setToken(newToken);
        setExpired(false);
      },
      signOut() {
        // The tab forgets the token even when the control plane does not answer.
        if (token)
          createAdminApi(token)
            .closeSession()
            .catch(() => {});
        end(false);
      },
    };
  }, [token, expired]);

  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider");
  return session;
}

/** The Admin API, in the pages that are only shown once signed in. */
export function useApi(): AdminApi {
  const { api } = useSession();
  if (!api) throw new Error("useApi needs an open session");
  return api;
}
