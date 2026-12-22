import { createContext, type ReactNode, useContext, useMemo } from "react";
import { useApi } from "../api/session";
import { EVERY_WORKSPACE, type Me } from "../api/types";
import { useResource } from "../api/useResource";
import { ErrorNotice, Loading } from "../ui/Feedback";

interface Account extends Me {
  /** SOAIG_ADMIN_TOKEN is not a user: it has no password and no tokens. */
  isUser: boolean;
  /** Has a role in every workspace, also in those created later. */
  readsEveryWorkspace: boolean;
  mayEdit(workspace: string): boolean;
  /** Reads the rights again, after they changed. */
  reload(): void;
}

const AccountContext = createContext<Account | null>(null);

/**
 * Tells the pages who is signed in, so that they only offer what the rights allow.
 * The control plane is the one that enforces them.
 */
export function AccountProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const { data: me, error, reload } = useResource("me", () => api.me());
  const account = useMemo(() => me && accountOf(me, reload), [me, reload]);

  if (account) return <AccountContext value={account}>{children}</AccountContext>;
  return <main className="starting">{error ? <ErrorNotice error={error} /> : <Loading />}</main>;
}

function accountOf(me: Me, reload: () => void): Account {
  const roleIn = (workspace: string) =>
    me.administrator ? "editor" : (me.roles[workspace] ?? me.roles[EVERY_WORKSPACE]);
  return {
    ...me,
    isUser: me.expires_at !== undefined,
    readsEveryWorkspace: roleIn(EVERY_WORKSPACE) !== undefined,
    mayEdit: (workspace) => roleIn(workspace) === "editor",
    reload,
  };
}

export function useAccount(): Account {
  const account = useContext(AccountContext);
  if (!account) throw new Error("useAccount needs an AccountProvider");
  return account;
}
