import type {
  AuditFilter,
  AuditPage,
  Change,
  GatewayList,
  JsonSchema,
  Kind,
  Me,
  ObjectDocument,
  PluginManifest,
  Problem,
  Rights,
  Snapshot,
  StoredObject,
  Token,
  User,
  Workspace,
} from "./types";

const PAGE_SIZE = 1000;

/** An answer of the Admin API that is not a success, or no answer at all (status 0). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly problems: Problem[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface AdminApi {
  /** Exchanges a name and a password for the token of a session. */
  openSession(name: string, password: string): Promise<{ token: string }>;
  closeSession(): Promise<void>;
  me(): Promise<Me>;
  changePassword(current: string, next: string): Promise<void>;
  tokens(): Promise<Token[]>;
  /** Only this answer holds the value of the token. */
  createToken(name: string, expiresAt: string): Promise<Token & { token: string }>;
  deleteToken(name: string): Promise<void>;
  users(): Promise<User[]>;
  user(name: string): Promise<User>;
  createUser(name: string, password: string, rights: Rights): Promise<User>;
  /** Without a password, the user keeps the current one. */
  updateUser(name: string, rights: Rights, password?: string): Promise<User>;
  deleteUser(name: string): Promise<void>;
  /** One page of the audit log, the latest changes first. */
  audit(filter: AuditFilter, before?: number): Promise<AuditPage>;
  snapshot(): Promise<Snapshot>;
  gateways(): Promise<GatewayList>;
  pluginManifests(): Promise<PluginManifest[]>;
  /** JSON Schema of the objects of a kind. */
  schema(kind: Kind): Promise<JsonSchema>;
  workspaces(): Promise<Workspace[]>;
  createWorkspace(name: string): Promise<Workspace>;
  deleteWorkspace(name: string): Promise<void>;
  /** Every object of a kind, by name. */
  list(workspace: string, kind: Kind): Promise<StoredObject[]>;
  get(workspace: string, kind: Kind, name: string): Promise<StoredObject>;
  create(workspace: string, kind: Kind, document: ObjectDocument): Promise<StoredObject>;
  replace(workspace: string, kind: Kind, name: string, document: ObjectDocument): Promise<StoredObject>;
  delete(workspace: string, kind: Kind, name: string): Promise<void>;
  /** Brings a workspace to the state of a declarative file, or only lists the changes. */
  apply(workspace: string, yaml: string, options: { dryRun: boolean }): Promise<Change[]>;
}

/** Path of an object, or of its collection when there is no name. */
export function objectPath(workspace: string, kind: Kind, name?: string): string {
  const collection = `/v1/workspaces/${encodeURIComponent(workspace)}/${kind}`;
  return name === undefined ? collection : `${collection}/${encodeURIComponent(name)}`;
}

/**
 * Client of the Admin API, which is served on the same origin as the portal.
 * It needs no token to open a session. onUnauthorized is called when the token is refused.
 */
export function createAdminApi(token?: string, onUnauthorized: () => void = () => {}): AdminApi {
  async function request<T>(method: string, path: string, body?: string, contentType = "application/json") {
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    if (body !== undefined) headers["Content-Type"] = contentType;
    let response: Response;
    try {
      response = await fetch(path, { method, headers, body, cache: "no-store" });
    } catch {
      throw new ApiError(0, "The control plane does not answer.");
    }
    if (response.status === 401) onUnauthorized();
    if (!response.ok) throw await errorOf(response);
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  const send = <T>(method: string, path: string, document: unknown) =>
    request<T>(method, path, JSON.stringify(document));

  const items = async <T>(path: string) => (await request<{ items: T[] }>("GET", path)).items;

  /** Follows the pages of a collection to the last one. */
  async function everyItem<T>(path: string): Promise<T[]> {
    const found: T[] = [];
    let after: string | undefined;
    do {
      const query = new URLSearchParams({ limit: String(PAGE_SIZE), ...(after && { after }) });
      const page = await request<{ items: T[]; next?: string }>("GET", `${path}?${query}`);
      found.push(...page.items);
      after = page.next;
    } while (after);
    return found;
  }

  const userPath = (name: string) => `/v1/users/${encodeURIComponent(name)}`;

  return {
    openSession: (name, password) => send("POST", "/v1/session", { name, password }),
    closeSession: () => request("DELETE", "/v1/session"),
    me: () => request("GET", "/v1/me"),
    changePassword: (current, next) => send("PUT", "/v1/me/password", { current, new: next }),
    tokens: () => items("/v1/me/tokens"),
    createToken: (name, expiresAt) => send("POST", "/v1/me/tokens", { name, expires_at: expiresAt }),
    deleteToken: (name) => request("DELETE", `/v1/me/tokens/${encodeURIComponent(name)}`),
    users: () => everyItem("/v1/users"),
    user: (name) => request("GET", userPath(name)),
    createUser: (name, password, { administrator, roles }) =>
      send("POST", "/v1/users", { name, password, administrator, roles }),
    updateUser: (name, { administrator, roles }, password) =>
      send("PUT", userPath(name), { administrator, roles, password }),
    deleteUser: (name) => request("DELETE", userPath(name)),
    audit: (filter, before) =>
      request(
        "GET",
        `/v1/audit?${new URLSearchParams({ ...filter, ...(before && { before: String(before) }) })}`,
      ),
    snapshot: () => request("GET", "/v1/snapshot"),
    gateways: () => request("GET", "/v1/data-planes"),
    pluginManifests: () => items("/v1/plugins"),
    schema: (kind) => request("GET", `/schemas/${kind.slice(0, -1)}.json`),
    workspaces: () => items("/v1/workspaces"),
    createWorkspace: (name) => send("POST", "/v1/workspaces", { name }),
    deleteWorkspace: (name) => request("DELETE", `/v1/workspaces/${encodeURIComponent(name)}`),
    list: (workspace, kind) => everyItem(objectPath(workspace, kind)),
    get: (workspace, kind, name) => request("GET", objectPath(workspace, kind, name)),
    create: (workspace, kind, document) => send("POST", objectPath(workspace, kind), document),
    replace: (workspace, kind, name, document) => send("PUT", objectPath(workspace, kind, name), document),
    delete: (workspace, kind, name) => request("DELETE", objectPath(workspace, kind, name)),
    async apply(workspace, yaml, { dryRun }) {
      const path = `/v1/workspaces/${encodeURIComponent(workspace)}/config${dryRun ? "?dry_run=true" : ""}`;
      return (await request<{ changes: Change[] }>("PUT", path, yaml, "application/yaml")).changes;
    },
  };
}

async function errorOf(response: Response): Promise<ApiError> {
  try {
    const { error } = await response.json();
    return new ApiError(response.status, error.message, error.problems);
  } catch {
    // A proxy in front of the control plane may answer with something else than JSON.
    return new ApiError(response.status, `The control plane answered with status ${response.status}.`);
  }
}
