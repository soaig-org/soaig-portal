import { createContext, type ReactNode, useContext, useMemo, useState } from "react";
import { type AdminApi, bearer, createAdminApi } from "./client";

// sessionStorage: the session survives a reload, but neither the tab nor another one. This is
// only half of its token: the browser keeps the other one in a cookie, which no script reads.
const SESSION_KEY = "soaig.session";

interface Session {
  /** Absent until someone signs in. */
  api?: AdminApi;
  /** The session ended by itself. */
  expired: boolean;
  signIn(token: string): Promise<void>;
  signOut(options?: { expired: boolean }): void;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [key, setKey] = useState(() => sessionStorage.getItem(SESSION_KEY));
  const [expired, setExpired] = useState(false);

  const session = useMemo<Session>(() => {
    const end = (isExpired: boolean) => {
      sessionStorage.removeItem(SESSION_KEY);
      setKey(null);
      setExpired(isExpired);
    };
    return {
      api: key ? createAdminApi(`Session ${key}`, () => end(true)) : undefined,
      expired,
      async signIn(token) {
        const newKey = await createAdminApi(bearer(token)).keepSession();
        sessionStorage.setItem(SESSION_KEY, newKey);
        setKey(newKey);
        setExpired(false);
      },
      signOut({ expired } = { expired: false }) {
        // The tab forgets the session even when the control plane does not answer.
        if (key)
          createAdminApi(`Session ${key}`)
            .closeSession()
            .catch(() => {});
        end(expired);
      },
    };
  }, [key, expired]);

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
