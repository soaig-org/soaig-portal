import type {
  Activity,
  AdminLink,
  Alerts,
  AlertsDocument,
  AuditFilter,
  AuditPage,
  Ban,
  CertificateDocument,
  Certificates,
  Challenge,
  Change,
  ClientAuthority,
  ClientCertificateDocument,
  ClientCertificates,
  Cluster,
  ClusterDocument,
  CostBudgets,
  CostFilter,
  Costs,
  CountryTraffic,
  Factor,
  FilterOutcome,
  Findings,
  GatewayList,
  Group,
  InstalledPlugin,
  InstalledPlugins,
  JoinToken,
  JsonSchema,
  Kind,
  LiveFilter,
  LiveRequests,
  Me,
  NewAccount,
  NewClientCertificate,
  NewServerCertificate,
  NewServerRenewal,
  ObjectDocument,
  OfferedPlugin,
  OpenedSession,
  PluginManifest,
  Problem,
  Provided,
  Rights,
  SecondFactor,
  ServerAuthority,
  ServerCertificateDocument,
  ServerCertificates,
  Settings,
  SignInAnswer,
  SignInMethods,
  SignUp,
  SignUpDocument,
  Snapshot,
  StatusPage,
  StatusPageDocument,
  StoredObject,
  Token,
  TokenBudget,
  TokenScope,
  ToolProposal,
  User,
  UserDocument,
  Workspace,
  WorkspaceSettings,
  WorkspaceType,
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
  signInMethods(): Promise<SignInMethods>;
  /** Exchanges a name and a password for the token of a session, or for the second factor to give. */
  openSession(name: string, password: string): Promise<SignInAnswer>;
  /** Gives the second factor, or a recovery code. */
  answerChallenge(challenge: string, code: string): Promise<OpenedSession>;
  /** The same, with what the identity provider gave. */
  redeemCode(code: string, verifier: string): Promise<{ token: string }>;
  /** Creates an administrator, or gives one a new password, and returns the token of a session. */
  useAdminLink(link: AdminLink): Promise<{ token: string }>;
  /** Sends a link to the address. */
  requestSignUp(email: string): Promise<void>;
  /** Creates an account and its workspace, then answers like openSession. */
  createAccount(account: NewAccount): Promise<SignInAnswer>;
  secondFactor(): Promise<SecondFactor>;
  /** Without any method, a password is enough. */
  saveSecondFactor(methods: Factor[]): Promise<SecondFactor>;
  signUp(): Promise<SignUp>;
  saveSignUp(document: SignUpDocument): Promise<SignUp>;
  /** Moves the token of this client to a cookie, and returns the key that goes with it. */
  keepSession(): Promise<string>;
  closeSession(): Promise<void>;
  me(): Promise<Me>;
  changePassword(current: string, next: string): Promise<void>;
  /** Gives the application to add. It is only used after a first code. */
  beginAuthenticator(password: string): Promise<Challenge>;
  /** Returns the recovery codes. */
  finishAuthenticator(challenge: string, code: string): Promise<string[]>;
  tokens(): Promise<Token[]>;
  /** Only this answer holds the value of the token. */
  createToken(name: string, expiresAt: string, scope?: TokenScope): Promise<Token & { token: string }>;
  deleteToken(name: string): Promise<void>;
  users(): Promise<User[]>;
  user(name: string): Promise<User>;
  createUser(name: string, document: UserDocument): Promise<User>;
  /** Without a password, the user keeps the current one. */
  updateUser(name: string, document: UserDocument): Promise<User>;
  deleteUser(name: string): Promise<void>;
  /** Forgets the application that somebody lost, and closes their sessions. */
  removeAuthenticator(name: string): Promise<void>;
  groups(): Promise<Group[]>;
  saveGroup(name: string, rights: Rights): Promise<Group>;
  deleteGroup(name: string): Promise<void>;
  clusters(): Promise<Cluster[]>;
  cluster(name: string): Promise<Cluster>;
  saveCluster(name: string, document: ClusterDocument): Promise<Cluster>;
  deleteCluster(name: string): Promise<void>;
  /** One page of the audit log, the latest changes first. */
  audit(filter: AuditFilter, before?: number): Promise<AuditPage>;
  snapshot(): Promise<Snapshot>;
  gateways(): Promise<GatewayList>;
  /** Its certificate is refused from then on. */
  removeGateway(name: string): Promise<void>;
  joinTokens(): Promise<JoinToken[]>;
  /** Without an end, the control plane chooses a short one. A cluster needs it. */
  createJoinToken(
    document: Pick<JoinToken, "name" | "cluster"> & Partial<Pick<JoinToken, "expires_at">>,
  ): Promise<JoinToken & { token: string }>;
  deleteJoinToken(name: string): Promise<void>;
  /** The active settings of the control plane and of the gateways, without the secrets. */
  settings(): Promise<Settings>;
  /** Which services answer, and which consumers use them. */
  activity(): Promise<Activity>;
  /** What the gateways found suspicious in the last 24 hours. */
  findings(): Promise<Findings>;
  /** The addresses that the gateways refuse for a while. */
  bans(): Promise<Ban[]>;
  liftBan(workspace: string, address: string): Promise<void>;
  /** What the consumers used of their token budgets. */
  tokenBudgets(): Promise<TokenBudget[]>;
  /** Where the requests come from, on the routes with the plugin geoip. */
  countries(): Promise<CountryTraffic[]>;
  /** The requests since the last reading. Without after, those that come from now on. */
  liveRequests(filter: LiveFilter, after?: number): Promise<LiveRequests>;
  /** What the calls that have a price cost. */
  costs(filter: CostFilter): Promise<Costs>;
  /** The same, for a spreadsheet. */
  costsFile(filter: CostFilter): Promise<Blob>;
  /** What is spent of the budgets this month. */
  costBudgets(workspace?: string): Promise<CostBudgets>;
  pluginManifests(): Promise<PluginManifest[]>;
  /** What can be installed. Fails with status 409 when the control plane has no marketplace. */
  marketplace(): Promise<OfferedPlugin[]>;
  installedPlugins(): Promise<InstalledPlugins>;
  /** Installs a plugin, or changes its version. */
  installPlugin(name: string, version: string): Promise<InstalledPlugin>;
  uninstallPlugin(name: string): Promise<void>;
  /**
   * Sends the archive of a plugin that nobody signed. Without workspaces, one that is there keeps its own.
   * Null opens it to all of them. A dry run only checks the file.
   */
  uploadPlugin(
    archive: Blob,
    options: { workspaces?: string[] | null; dryRun?: boolean },
  ): Promise<InstalledPlugin>;
  /** Replaces the workspaces that may use an uploaded plugin. Null opens it to all of them. */
  shareUploadedPlugin(name: string, workspaces: string[] | null): Promise<InstalledPlugin>;
  /** The tools that an OpenAPI document describes. Nothing is stored. */
  proposeTools(document: string): Promise<ToolProposal>;
  /** Checks a filter of jq, and runs it on a JSON document when there is one. */
  tryFilter(filter: string, input?: string): Promise<FilterOutcome>;
  /** JSON Schema of the objects of a kind. */
  schema(kind: Kind): Promise<JsonSchema>;
  /** Who receives the problems of a workspace. Without it, those of all of them and of the control plane. */
  alerts(workspace?: string): Promise<Alerts>;
  saveAlerts(document: AlertsDocument, workspace?: string): Promise<Alerts>;
  /** Fails with status 404 when none is published. */
  statusPage(workspace: string): Promise<StatusPage>;
  /** A page that exists keeps its link. */
  saveStatusPage(workspace: string, document: StatusPageDocument): Promise<StatusPage>;
  deleteStatusPage(workspace: string): Promise<void>;
  certificates(workspace: string): Promise<Certificates>;
  /** Adds a certificate, or replaces the one of this name. */
  saveCertificate(workspace: string, name: string, document: CertificateDocument): Promise<void>;
  deleteCertificate(workspace: string, name: string): Promise<void>;
  clientCertificates(workspace: string): Promise<ClientCertificates>;
  /** With replace, every certificate that the current authority signed is refused. */
  createClientAuthority(workspace: string, replace: boolean): Promise<ClientAuthority>;
  deleteClientAuthority(workspace: string): Promise<void>;
  createClientCertificate(
    workspace: string,
    document: ClientCertificateDocument,
  ): Promise<NewClientCertificate>;
  /** The gateways refuse it from then on. */
  revokeClientCertificate(workspace: string, serial: string): Promise<void>;
  serverCertificates(workspace: string): Promise<ServerCertificates>;
  /** With replace, the gateways accept the current authority too, until it is removed. */
  createServerAuthority(workspace: string, replace: boolean): Promise<ServerAuthority>;
  deleteServerAuthority(workspace: string): Promise<void>;
  /** The gateways refuse what the authority before the current one signed. */
  removeFormerServerAuthority(workspace: string): Promise<void>;
  createServerCertificate(
    workspace: string,
    document: ServerCertificateDocument,
  ): Promise<NewServerCertificate>;
  revokeServerCertificate(workspace: string, serial: string): Promise<void>;
  createServerRenewal(workspace: string, service: string): Promise<NewServerRenewal>;
  /** The certificates that the server has stay good. */
  deleteServerRenewal(workspace: string, service: string): Promise<void>;
  workspaces(): Promise<Workspace[]>;
  createWorkspace(name: string, type: WorkspaceType): Promise<Workspace>;
  /** Replaces the limits that are given, and keeps the others. Null removes a limit. */
  updateWorkspace(name: string, settings: Partial<WorkspaceSettings>): Promise<Workspace>;
  deleteWorkspace(name: string): Promise<void>;
  /** Every object of a kind, by name. */
  list(workspace: string, kind: Kind): Promise<StoredObject[]>;
  get(workspace: string, kind: Kind, name: string): Promise<StoredObject>;
  /** What the plugins of a workspace bring, which the lists do not hold. */
  provided(workspace: string): Promise<Provided>;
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

const EVERY_WORKSPACE = ["*"];

function uploadPath({ workspaces = [], dryRun }: { workspaces?: string[] | null; dryRun?: boolean }): string {
  const query = new URLSearchParams((workspaces ?? EVERY_WORKSPACE).map((name) => ["workspace", name]));
  if (dryRun) query.set("dry_run", "true");
  return `/v1/installed-plugins?${query}`;
}

/** Authorization of whoever has the whole token. */
export const bearer = (token: string) => `Bearer ${token}`;

/**
 * Client of the Admin API, which is served on the same origin as the portal.
 * It needs no authorization to open a session. onUnauthorized is called when it is refused.
 */
export function createAdminApi(authorization?: string, onUnauthorized: () => void = () => {}): AdminApi {
  async function call(method: string, path: string, body?: string | Blob, contentType = "application/json") {
    const headers: Record<string, string> = authorization ? { Authorization: authorization } : {};
    if (body !== undefined) headers["Content-Type"] = contentType;
    let response: Response;
    try {
      response = await fetch(path, { method, headers, body, cache: "no-store" });
    } catch {
      throw new ApiError(0, "The control plane does not answer.");
    }
    if (response.status === 401) onUnauthorized();
    if (!response.ok) throw await errorOf(response);
    return response;
  }

  async function request<T>(...parameters: Parameters<typeof call>) {
    const response = await call(...parameters);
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

  const costsPath = ({ month, workspace }: CostFilter, format = "json") =>
    `/v1/costs?${new URLSearchParams({ format, ...(month && { month }), ...(workspace && { workspace }) })}`;

  const at = (collection: string, name: string) => `/v1/${collection}/${encodeURIComponent(name)}`;

  const alertsOf = (workspace?: string) =>
    workspace ? `${at("workspaces", workspace)}/alerts` : "/v1/alerts";
  const certificatesOf = (workspace: string, name = "") =>
    `${at("workspaces", workspace)}/certificates${name && `/${encodeURIComponent(name)}`}`;
  const clientsOf = (workspace: string, what: string) => `${at("workspaces", workspace)}/client-${what}`;
  const serversOf = (workspace: string, what: string) => `${at("workspaces", workspace)}/server-${what}`;
  const statusPageOf = (workspace: string) => `${at("workspaces", workspace)}/status-page`;

  return {
    signInMethods: () => request("GET", "/v1/session/methods"),
    openSession: (name, password) => send("POST", "/v1/session", { name, password }),
    answerChallenge: (challenge, code) => send("POST", "/v1/session/second-factor", { challenge, code }),
    redeemCode: (code, verifier) => send("POST", "/v1/session", { code, verifier }),
    useAdminLink: (link) => send("POST", "/v1/session/admin-link", link),
    requestSignUp: (email) => send("POST", "/v1/sign-up/requests", { email }),
    createAccount: (account) => send("POST", "/v1/sign-up/accounts", account),
    signUp: () => request("GET", "/v1/sign-up"),
    saveSignUp: (document) => send("PUT", "/v1/sign-up", document),
    secondFactor: () => request("GET", "/v1/second-factor"),
    saveSecondFactor: (methods) => send("PUT", "/v1/second-factor", { methods }),
    keepSession: async () => (await request<{ key: string }>("PUT", "/v1/session")).key,
    closeSession: () => request("DELETE", "/v1/session"),
    me: () => request("GET", "/v1/me"),
    changePassword: (current, next) => send("PUT", "/v1/me/password", { current, new: next }),
    beginAuthenticator: (password) => send("POST", "/v1/me/authenticator", { password }),
    async finishAuthenticator(challenge, code) {
      const path = "/v1/me/authenticator";
      return (await send<{ recovery_codes: string[] }>("PUT", path, { challenge, code })).recovery_codes;
    },
    tokens: () => items("/v1/me/tokens"),
    createToken: (name, expiresAt, scope) =>
      send("POST", "/v1/me/tokens", { name, expires_at: expiresAt, scope }),
    deleteToken: (name) => request("DELETE", at("me/tokens", name)),
    users: () => everyItem("/v1/users"),
    user: (name) => request("GET", at("users", name)),
    createUser: (name, document) => send("POST", "/v1/users", { name, ...document }),
    updateUser: (name, document) => send("PUT", at("users", name), document),
    deleteUser: (name) => request("DELETE", at("users", name)),
    removeAuthenticator: (name) => request("DELETE", `${at("users", name)}/authenticator`),
    groups: () => items("/v1/groups"),
    saveGroup: (name, { administrator, roles }) => send("PUT", at("groups", name), { administrator, roles }),
    deleteGroup: (name) => request("DELETE", at("groups", name)),
    clusters: () => items("/v1/clusters"),
    cluster: (name) => request("GET", at("clusters", name)),
    saveCluster: (name, document) => send("PUT", at("clusters", name), document),
    deleteCluster: (name) => request("DELETE", at("clusters", name)),
    audit: (filter, before) =>
      request(
        "GET",
        `/v1/audit?${new URLSearchParams({ ...filter, ...(before && { before: String(before) }) })}`,
      ),
    snapshot: () => request("GET", "/v1/snapshot"),
    gateways: () => request("GET", "/v1/data-planes"),
    removeGateway: (name) => request("DELETE", at("data-planes", name)),
    joinTokens: () => items("/v1/join-tokens"),
    createJoinToken: (document) => send("POST", "/v1/join-tokens", document),
    deleteJoinToken: (name) => request("DELETE", at("join-tokens", name)),
    settings: () => request("GET", "/v1/settings"),
    activity: () => request("GET", "/v1/activity"),
    findings: () => request("GET", "/v1/findings"),
    bans: () => items("/v1/bans"),
    liftBan: (workspace, address) =>
      request("DELETE", `${at("workspaces", workspace)}/bans/${encodeURIComponent(address)}`),
    tokenBudgets: () => items("/v1/token-budgets"),
    countries: () => items("/v1/traffic/countries"),
    liveRequests: (filter, after) =>
      request(
        "GET",
        `/v1/traffic/requests?${new URLSearchParams({ ...filter, ...(after !== undefined && { after: String(after) }) })}`,
      ),
    costs: (filter) => request("GET", costsPath(filter)),
    costsFile: async (filter) => (await call("GET", costsPath(filter, "csv"))).blob(),
    costBudgets: (workspace) =>
      request("GET", `/v1/cost-budgets${workspace ? `?${new URLSearchParams({ workspace })}` : ""}`),
    pluginManifests: () => items("/v1/plugins"),
    marketplace: () => items("/v1/marketplace"),
    installedPlugins: () => request("GET", "/v1/installed-plugins"),
    installPlugin: (name, version) => send("PUT", at("installed-plugins", name), { version }),
    uninstallPlugin: (name) => request("DELETE", at("installed-plugins", name)),
    uploadPlugin: (archive, options) => request("POST", uploadPath(options), archive, "application/gzip"),
    shareUploadedPlugin: (name, workspaces) =>
      send("PUT", `${at("installed-plugins", name)}/workspaces`, {
        workspaces: workspaces ?? EVERY_WORKSPACE,
      }),
    proposeTools: (document) => request("POST", "/v1/mcp/tools", document, "application/yaml"),
    tryFilter: (filter, input) => request("POST", "/v1/filters/preview", JSON.stringify({ filter, input })),
    schema: (kind) => request("GET", `/schemas/${kind.slice(0, -1)}.json`),
    alerts: (workspace) => request("GET", alertsOf(workspace)),
    saveAlerts: (document, workspace) => send("PUT", alertsOf(workspace), document),
    statusPage: (workspace) => request("GET", statusPageOf(workspace)),
    saveStatusPage: (workspace, document) => send("PUT", statusPageOf(workspace), document),
    deleteStatusPage: (workspace) => request("DELETE", statusPageOf(workspace)),
    certificates: (workspace) => request("GET", certificatesOf(workspace)),
    saveCertificate: (workspace, name, document) => send("PUT", certificatesOf(workspace, name), document),
    deleteCertificate: (workspace, name) => request("DELETE", certificatesOf(workspace, name)),
    clientCertificates: (workspace) => request("GET", clientsOf(workspace, "certificates")),
    createClientAuthority: (workspace, replace) =>
      send("POST", clientsOf(workspace, "authority"), { replace }),
    deleteClientAuthority: (workspace) => request("DELETE", clientsOf(workspace, "authority")),
    createClientCertificate: (workspace, document) =>
      send("POST", clientsOf(workspace, "certificates"), document),
    revokeClientCertificate: (workspace, serial) =>
      request("DELETE", clientsOf(workspace, `certificates/${encodeURIComponent(serial)}`)),
    serverCertificates: (workspace) => request("GET", serversOf(workspace, "certificates")),
    createServerAuthority: (workspace, replace) =>
      send("POST", serversOf(workspace, "authority"), { replace }),
    deleteServerAuthority: (workspace) => request("DELETE", serversOf(workspace, "authority")),
    removeFormerServerAuthority: (workspace) => request("DELETE", serversOf(workspace, "authority/former")),
    createServerCertificate: (workspace, document) =>
      send("POST", serversOf(workspace, "certificates"), document),
    revokeServerCertificate: (workspace, serial) =>
      request("DELETE", serversOf(workspace, `certificates/${encodeURIComponent(serial)}`)),
    createServerRenewal: (workspace, service) => send("POST", serversOf(workspace, "renewals"), { service }),
    deleteServerRenewal: (workspace, service) =>
      request("DELETE", serversOf(workspace, `renewals/${encodeURIComponent(service)}`)),
    workspaces: () => items("/v1/workspaces"),
    createWorkspace: (name, type) => send("POST", "/v1/workspaces", { name, type }),
    updateWorkspace: (name, settings) => send("PUT", at("workspaces", name), settings),
    deleteWorkspace: (name) => request("DELETE", at("workspaces", name)),
    list: (workspace, kind) => everyItem(objectPath(workspace, kind)),
    get: (workspace, kind, name) => request("GET", objectPath(workspace, kind, name)),
    provided: (workspace) => request("GET", `${at("workspaces", workspace)}/provided`),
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
