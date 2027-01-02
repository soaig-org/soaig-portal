import { vi } from "vitest";
import { parse } from "yaml";
import {
  type Activity,
  type Alerts,
  type AuditEntry,
  type Ban,
  type Certificates,
  type Challenge,
  type Change,
  type ClientCertificates,
  type Cluster,
  type Cost,
  type CostBudget,
  type CountryTraffic,
  type Findings,
  type Gateway,
  type Group,
  type InstalledPlugin,
  type JoinToken,
  KINDS,
  type Kind,
  type LiveRequest,
  type Me,
  type OfferedPlugin,
  type Provided,
  type Release,
  type SecondFactor,
  type ServerCertificates,
  type Settings,
  type SignUp,
  type StatusPage,
  type StoredObject,
  type Token,
  type TokenBudget,
  type ToolProposal,
  type User,
  type WorkspaceType,
} from "../api/types";
import {
  certificate,
  clientCertificate,
  gateway,
  MANIFESTS,
  SCHEMAS,
  serverCertificate,
  stored,
} from "./fixtures";

export const TOKEN = "test-token";
/** What the tab keeps of the token. The cookie holds the rest. */
export const KEY = "test-key";
export const PASSWORD = "a long password";
/** The code that the application, or the email, gives. */
export const CODE = "123456";
export const RECOVERY_CODES = ["AAAA-BBBB-CCCC-DDDD", "EEEE-FFFF-GGGG-HHHH"];

const DATE = "2026-12-21T12:00:00Z";
const DATES = { created_at: DATE, updated_at: DATE };
const ALICE = { first_name: "Alice", last_name: "Martin", email: "alice@example.com" };
const AUDIT_PAGE = 2;

interface Failure {
  status: number;
  body: unknown;
}

/** An Admin API in memory, behind fetch. Tests read and change its fields. */
export class FakeAdminApi {
  version = 7;
  gateways: Gateway[] = [gateway()];
  settings: Settings = { control_plane: [], gateways: [] };
  newerRelease: Release | null = null;
  workspaces = ["default", "staging"];
  /** Hosts of the workspaces that have a limit. */
  hosts: Record<string, string[] | null> = {};
  /** Plugins of the workspaces that have a limit. */
  allowedPlugins: Record<string, string[] | null> = {};
  /** Types of the workspaces that have one. */
  types: Record<string, WorkspaceType | null> = {};
  /** Users who manage a workspace. */
  managers: Record<string, string | null> = {};
  objects: Record<Kind, StoredObject[]> = {
    services: [stored("orders", { protocol: "http", host: "orders.internal", port: 8080, path: "/" })],
    routes: [stored("orders", { service: "orders", paths: ["/orders"], strip_path: true })],
    upstreams: [stored("pool", { targets: [{ host: "10.0.0.1", port: 80 }] })],
    consumers: [stored("mobile-app", { groups: ["partners"] })],
    keys: [stored("mobile-key", { consumer: "mobile-app", sha256: "ab" })],
    plugins: [
      stored("orders-quota", { plugin: "rate-limiting", enabled: true, route: "orders", config: {} }),
    ],
  };
  /** Objects of the workspaces that do not hold the same ones. */
  objectsOf: Record<string, Partial<Record<Kind, StoredObject[]>>> = {};
  changes: Change[] = [];
  me: Me = { name: "admin-token", administrator: true, roles: {} };
  users: User[] = [
    { name: "alice", administrator: false, roles: { "*": "viewer", staging: "editor" }, ...ALICE, ...DATES },
    { name: "bob", administrator: true, roles: {}, ...DATES, last_seen_at: DATE },
  ];
  tokens: Token[] = [{ name: "ci", created_at: DATE, expires_at: "2027-06-01T00:00:00Z" }];
  auditLog: AuditEntry[] = [];
  /** Name of the identity provider, if any. */
  provider?: string;
  /** Whether the control plane has an administrator token. */
  adminToken = true;
  /** Whether people receive the link of a sign-up. */
  sendsEmails = true;
  groups: Group[] = [{ name: "/team/admin", administrator: true, roles: {} }];
  clusters: Cluster[] = [
    { name: "payments", workspaces: ["staging"], service_accounts: ["pay:gateway"], data_planes: 2 },
    { name: "unknown", workspaces: [], data_planes: 1 },
  ];
  joinTokens: JoinToken[] = [];
  /** What an OpenAPI document becomes, whatever its content. */
  proposal: ToolProposal = { base_path: "/", tools: [], skipped: [] };
  activity: Activity = { services: [], consumers: [], missing_secrets: [] };
  provided: Provided = { services: [], routes: [], plugins: [] };
  findings: Findings = { since: "2026-12-20T13:00:00Z", counts: [], countries: [], rules: [], requests: [] };
  bans: Ban[] = [];
  budgets: TokenBudget[] = [];
  countries: CountryTraffic[] = [];
  /** What the gateways answered since the last reading, which takes it. */
  live: LiveRequest[] = [];
  /** How many others passed. */
  skipped = 0;
  /** By month, the latest first. */
  costs: Record<string, Cost[]> = {};
  costBudgets: CostBudget[] = [];
  /** Who receives the problems, by path. */
  alerts: Record<string, Alerts> = {};
  signUp: SignUp = {
    available: true,
    enabled: false,
    email_domains: [],
    host_domain: "",
    plugins: null,
    cluster: null,
  };
  secondFactor: SecondFactor = { methods: [], available: ["app", "email"], users_without_email: 1 };
  /** What the sign in asks for after the password, if anything. */
  challenge?: Omit<Challenge, "challenge">;
  statusPage?: StatusPage;
  /** Workspaces whose certificates an authority signs. */
  automatic: Record<string, boolean> = {};
  /** Who signs the certificates of the clients of a workspace. */
  clientAuthorities: Record<string, string | null> = {};
  clientRevocations: Record<string, string | null> = {};
  certificates: Certificates = {
    available: true,
    items: [],
    authority: "https://acme-v02.api.letsencrypt.org/directory",
    automatic: [],
  };
  clientCertificates: ClientCertificates = { available: true, authority: null, items: [] };
  serverCertificates: ServerCertificates = {
    available: true,
    authority: null,
    former: null,
    used: false,
    renewals: [],
    items: [],
  };
  /** What the gateways have. */
  manifests = MANIFESTS;
  offers: OfferedPlugin[] = [];
  installed: InstalledPlugin[] = [];
  /** Plugins that an update took out of the image. */
  missing: string[] = [];
  /** What the control plane reads in the files that it receives. */
  package = { name: "greeter", version: "0.1.0" };
  /** Every request, as "METHOD path". */
  requests: string[] = [];
  bodies: string[] = [];
  private failures = new Map<string, Failure>();

  constructor() {
    vi.stubGlobal("fetch", (path: string, init: RequestInit) => this.fetch(path, init));
  }

  /** Makes a request fail, once. */
  fail(request: string, status: number, message: string, problems?: unknown[]) {
    this.failures.set(request, { status, body: { error: { code: "test", message, problems } } });
  }

  private async fetch(path: string, { method = "GET", headers, body }: RequestInit): Promise<Response> {
    const request = `${method} ${path}`;
    this.requests.push(request);
    if (body) this.bodies.push(String(body));

    const failure = this.failures.get(request);
    if (failure) {
      this.failures.delete(request);
      return Response.json(failure.body, { status: failure.status });
    }
    if (request === "GET /v1/session/methods") {
      const { enabled, email_domains, host_domain } = this.signUp;
      return Response.json({
        password: true,
        oidc: this.provider ? { name: this.provider } : null,
        sign_up: enabled ? { email_domains, host_domain, emails: this.sendsEmails } : null,
        admin_token: this.adminToken,
        first_administrator: this.users.length === 0,
        https_only: true,
      });
    }
    if (request === "POST /v1/sign-up/requests") return new Response(null, { status: 204 });
    if (request === "POST /v1/sign-up/accounts") {
      const { name } = JSON.parse(String(body));
      return this.enter({ name, administrator: false, roles: { [name]: "editor" } });
    }
    if (request === "POST /v1/session/admin-link") {
      this.signInAs({ name: JSON.parse(String(body)).name, administrator: true, roles: {} });
      return Response.json({ token: TOKEN });
    }
    if (request === "POST /v1/session/second-factor") return this.answerChallenge(JSON.parse(String(body)));
    if (request === "POST /v1/session") return this.openSession(JSON.parse(String(body)));
    const authorization = new Headers(headers).get("Authorization") ?? "";
    if (![`Bearer ${TOKEN}`, `Session ${KEY}`].includes(authorization)) {
      const message = "A valid administrator token is required.";
      return Response.json({ error: { code: "unauthorized", message } }, { status: 401 });
    }
    if (request === "PUT /v1/session") return Response.json({ key: KEY });
    return this.answer(method, new URL(path, "http://admin"), String(body ?? ""));
  }

  private openSession({ name, password, code }: Record<string, string>): Response {
    if (code === "good") {
      this.signInAs({ name: "ada@example.com", administrator: true, roles: {}, external: true });
      return Response.json({ token: TOKEN });
    }
    const user = this.users.find((candidate) => [candidate.name, candidate.email].includes(name));
    if (user && password === PASSWORD) return this.enter(user);
    const message = "The name or the password is wrong.";
    return Response.json({ error: { code: "unauthorized", message } }, { status: 401 });
  }

  /** After a right password. */
  private enter({ authenticator, ...person }: Omit<Me, "authenticator"> & { authenticator?: boolean }) {
    this.signInAs(person);
    if (!this.challenge) return Response.json({ token: TOKEN });
    return Response.json({ challenge: "soaig_challenge", ...this.challenge }, { status: 202 });
  }

  private answerChallenge({ code = "" }: { code?: string }): Response {
    if (![CODE, ...RECOVERY_CODES].includes(code)) return wrongCode();
    return Response.json({ token: TOKEN, ...(this.challenge?.setup && { recovery_codes: RECOVERY_CODES }) });
  }

  private answerAuthenticator(method: string, body: string): Response {
    if (method === "POST") {
      const setup = { secret: "JBSWY3DPEHPK3PXP", uri: "otpauth://totp/Soaig:alice?secret=JBSWY3DPEHPK3PXP" };
      return Response.json({ challenge: "soaig_challenge", method: "app", setup }, { status: 201 });
    }
    if (JSON.parse(body).code !== CODE) return wrongCode();
    this.me.authenticator = { active: true, recovery_codes: RECOVERY_CODES.length };
    return Response.json({ recovery_codes: RECOVERY_CODES });
  }

  /** The token of the tests becomes the one of a user. */
  signInAs({ external = false, ...person }: Omit<Me, "expires_at">) {
    this.me = { ...person, external, expires_at: "2026-12-22T00:00:00Z" };
  }

  private answer(method: string, url: URL, body: string): Response {
    const { pathname } = url;
    if (pathname.startsWith("/v1/me/tokens")) return this.answerTokens(method, body);
    if (pathname === "/v1/me/authenticator") return this.answerAuthenticator(method, body);
    if (pathname === "/v1/second-factor") {
      if (method === "PUT") this.secondFactor = { ...this.secondFactor, ...JSON.parse(body) };
      return Response.json(this.secondFactor);
    }
    if (pathname.endsWith("/authenticator")) {
      this.users = this.users.map((user) => ({ ...user, authenticator: false }));
      return new Response(null, { status: 204 });
    }
    if (pathname.startsWith("/v1/users")) return this.answerUsers(method, pathname.split("/")[3], body);
    if (pathname.startsWith("/v1/groups")) {
      this.groups = change(this.groups, method, pathname, body);
      return answerCollection(this.groups, pathname);
    }
    if (pathname.startsWith("/v1/clusters")) {
      this.clusters = change(this.clusters, method, pathname, body);
      return answerCollection(this.clusters, pathname);
    }
    if (pathname.endsWith("/alerts")) return this.answerAlerts(method, pathname, body);
    if (pathname === "/v1/sign-up") {
      if (method === "PUT") this.signUp = { ...this.signUp, ...JSON.parse(body) };
      return Response.json(this.signUp);
    }
    if (pathname.endsWith("/status-page")) return this.answerStatusPage(method, body);
    if (pathname === "/v1/audit") return this.answerAudit(url.searchParams);
    if (pathname === "/v1/me") return Response.json(this.me);
    if (["/v1/session", "/v1/me/password"].includes(pathname)) return new Response(null, { status: 204 });
    if (pathname === "/v1/snapshot") return Response.json({ version: this.version, created_at: DATE });
    if (pathname.startsWith("/v1/join-tokens")) return this.answerJoinTokens(method, pathname, body);
    if (method === "DELETE" && pathname.startsWith("/v1/data-planes/")) {
      this.gateways = this.gateways.filter(({ name }) => name !== nameIn(pathname));
      return new Response(null, { status: 204 });
    }
    if (pathname === "/v1/data-planes")
      return Response.json({
        items: this.gateways,
        snapshot_version: this.version,
        control_plane_version: "0.4.0",
        newer_release: this.newerRelease,
      });
    if (pathname === "/v1/settings") return Response.json(this.settings);
    if (pathname === "/v1/activity") return Response.json(this.activity);
    if (pathname === "/v1/findings") return Response.json(this.findings);
    if (pathname === "/v1/bans") return Response.json({ items: this.bans });
    if (pathname === "/v1/token-budgets") return Response.json({ items: this.budgets });
    if (pathname === "/v1/traffic/countries") return Response.json({ items: this.countries });
    if (pathname === "/v1/traffic/requests")
      return Response.json({ items: this.live.splice(0), skipped: this.skipped, next: 5 });
    if (pathname === "/v1/costs") return this.answerCosts(url.searchParams);
    if (pathname === "/v1/cost-budgets") return this.answerCostBudgets(url.searchParams.get("workspace"));
    if (pathname === "/v1/plugins")
      return Response.json({ items: this.manifests.filter(({ name }) => !this.missing.includes(name)) });
    if (pathname === "/v1/marketplace") return Response.json({ items: this.offers });
    if (pathname.startsWith("/v1/installed-plugins")) return this.answerInstalled(method, url, body);
    if (pathname === "/v1/mcp/tools") return Response.json(this.proposal);
    if (pathname.startsWith("/schemas/")) {
      const kind = KINDS.find((candidate) => pathname === `/schemas/${candidate.slice(0, -1)}.json`);
      return Response.json(kind && SCHEMAS[kind]);
    }

    const [, , , workspace = "", collection, name] = pathname.split("/").map(decodeURIComponent);
    if (!workspace) {
      if (method === "POST") {
        const { name, type } = JSON.parse(body);
        this.workspaces.push(name);
        this.types[name] = type;
      }
      return Response.json({
        items: this.workspaces.map((name) => this.describe(name)),
      });
    }
    if (!collection && method === "PUT") {
      const settings = JSON.parse(body);
      const { hosts, plugins, manager, automatic_certificates: automatic } = settings;
      if (settings.client_authorities !== undefined)
        this.clientAuthorities[workspace] = settings.client_authorities;
      if (settings.client_revocations !== undefined)
        this.clientRevocations[workspace] = settings.client_revocations;
      if (automatic !== undefined) this.automatic[workspace] = automatic;
      if (hosts !== undefined) this.hosts[workspace] = hosts;
      if (plugins !== undefined) this.allowedPlugins[workspace] = plugins;
      if (settings.type !== undefined) this.types[workspace] = settings.type;
      if (manager !== undefined) this.managers[workspace] = manager;
      return Response.json(this.describe(workspace));
    }
    if (!collection) {
      this.workspaces = this.workspaces.filter((other) => other !== workspace);
      return new Response(null, { status: 204 });
    }
    if (collection === "provided") return Response.json(this.provided);
    if (collection === "bans") {
      this.bans = this.bans.filter((ban) => ban.workspace !== workspace || ban.address !== name);
      return new Response(null, { status: 204 });
    }
    if (collection === "certificates") return this.answerCertificates(method, name, body);
    if (collection === "client-authority") return this.answerClientAuthority(method);
    if (collection === "client-certificates") return this.answerClientCertificates(method, name, body);
    if (collection === "server-authority") return this.answerServerAuthority(method, name);
    if (collection === "server-certificates") return this.answerServerCertificates(method, name, body);
    if (collection === "server-renewals") return this.answerServerRenewals(method, name, body);
    if (collection === "config" && !url.search && method === "PUT") return this.applyConfig(body);
    if (collection === "config") return Response.json({ changes: this.changes });
    const own = this.objectsOf[workspace]?.[collection as Kind];
    if (own && !name) return Response.json({ items: own });
    return this.answerObjects(method, collection as Kind, name, body);
  }

  /** Replaces the kinds that the file holds. */
  private applyConfig(yaml: string): Response {
    const file = parse(yaml);
    for (const kind of KINDS) {
      if (file[kind]) this.objects[kind] = file[kind].map((o: StoredObject) => stored(o.name, o));
    }
    return Response.json({ changes: this.changes });
  }

  private describe(name: string) {
    const manager = this.managers[name] ?? null;
    const { first_name, last_name, email } = this.users.find((user) => user.name === manager) ?? {};
    return {
      name,
      type: this.types[name] ?? null,
      hosts: this.hosts[name] ?? null,
      plugins: this.allowedPlugins[name] ?? null,
      manager,
      automatic_certificates: this.automatic[name] ?? false,
      client_authorities: this.clientAuthorities[name] ?? null,
      client_revocations: this.clientRevocations[name] ?? null,
      manager_profile: manager ? { first_name, last_name, email } : undefined,
      created_at: DATE,
    };
  }

  private answerCosts(query: URLSearchParams): Response {
    if (query.get("format") === "csv") return new Response("month,workspace\n");
    const [month, workspace] = [query.get("month") ?? "2026-12", query.get("workspace")];
    const items = (this.costs[month] ?? []).filter((cost) => !workspace || cost.workspace === workspace);
    return Response.json({ month, months: Object.keys(this.costs), items });
  }

  private answerCostBudgets(workspace: string | null): Response {
    const items = this.costBudgets.filter((budget) => !workspace || budget.workspace === workspace);
    return Response.json({ month: "2026-12", resets_at: "2027-01-01T00:00:00Z", items });
  }

  private answerTokens(method: string, body: string): Response {
    if (method === "GET") return Response.json({ items: this.tokens });
    if (method === "DELETE") {
      this.tokens = [];
      return new Response(null, { status: 204 });
    }
    const token = { created_at: DATE, ...JSON.parse(body) };
    this.tokens.push(token);
    return Response.json({ ...token, token: "soaig_token" });
  }

  private answerJoinTokens(method: string, path: string, body: string): Response {
    if (method === "DELETE") {
      this.joinTokens = this.joinTokens.filter(({ name }) => name !== nameIn(path));
      return new Response(null, { status: 204 });
    }
    if (method === "GET") return Response.json({ items: this.joinTokens });
    const token = { expires_at: DATE, ...JSON.parse(body), created_at: DATE };
    this.joinTokens.push(token);
    return Response.json({ ...token, token: "soaig_join_secret" }, { status: 201 });
  }

  private answerAlerts(method: string, path: string, body: string): Response {
    const current = this.alerts[path] ?? { enabled: true, addresses: [], min_severity: "warning" };
    this.alerts[path] = method === "PUT" ? { ...current, ...JSON.parse(body) } : current;
    return Response.json(this.alerts[path]);
  }

  private answerStatusPage(method: string, body: string): Response {
    if (method === "PUT") {
      const { enabled = true, path = "/status/secret" } = this.statusPage ?? {};
      this.statusPage = { enabled, path, ...JSON.parse(body) };
    }
    if (method === "DELETE") {
      this.statusPage = undefined;
      return new Response(null, { status: 204 });
    }
    if (this.statusPage) return Response.json(this.statusPage);
    const message = "This object does not exist.";
    return Response.json({ error: { code: "not_found", message } }, { status: 404 });
  }

  private answerCertificates(method: string, name = "", body = ""): Response {
    if (method === "GET") return Response.json(this.certificates);
    const others = this.certificates.items.filter((item) => item.name !== name);
    this.certificates.items = others;
    if (method !== "PUT") return new Response(null, { status: 204 });
    const { purpose } = JSON.parse(body);
    const saved = certificate(name, { purpose, ...(purpose === "client" && { hosts: [] }) });
    others.push(saved);
    return Response.json(saved);
  }

  private answerClientAuthority(method: string): Response {
    const { items } = this.clientCertificates;
    items.length = 0;
    this.clientCertificates.authority =
      method === "POST"
        ? { certificate: "Soaig authority\n", not_after: "2036-12-24T00:00:00Z", used: false }
        : null;
    if (method === "DELETE") return new Response(null, { status: 204 });
    return Response.json(this.clientCertificates.authority, { status: 201 });
  }

  private answerClientCertificates(method: string, serial = "", body = ""): Response {
    const { items } = this.clientCertificates;
    if (method === "GET") return Response.json(this.clientCertificates);
    if (method === "DELETE") {
      const revoked = items.find((item) => item.serial === serial);
      if (revoked) revoked.revoked_at = DATE;
      return new Response(null, { status: 204 });
    }
    const { name, request } = JSON.parse(body);
    const saved = clientCertificate(name, { serial: `${items.length + 1}` });
    items.push(saved);
    const secret = request ? {} : { private_key: "the private key\n" };
    return Response.json({ ...saved, certificate: "the certificate\n", ...secret }, { status: 201 });
  }

  private answerServerAuthority(method: string, former?: string): Response {
    const servers = this.serverCertificates;
    if (method === "POST") {
      servers.former = servers.authority;
      servers.authority = { certificate: "Servers\n", not_after: "2036-12-24T00:00:00Z" };
      return Response.json(servers.authority, { status: 201 });
    }
    servers.former = null;
    if (!former) servers.authority = null;
    return new Response(null, { status: 204 });
  }

  private answerServerCertificates(method: string, serial = "", body = ""): Response {
    const { items } = this.serverCertificates;
    if (method === "GET") return Response.json(this.serverCertificates);
    if (method === "DELETE") {
      const revoked = items.find((item) => item.serial === serial);
      if (revoked) revoked.revoked_at = DATE;
      return new Response(null, { status: 204 });
    }
    const { service, request } = JSON.parse(body);
    const saved = serverCertificate(service, { serial: `${items.length + 1}` });
    items.push(saved);
    const secret = request ? {} : { private_key: "the private key\n" };
    return Response.json({ ...saved, certificate: "the certificate\n", ...secret }, { status: 201 });
  }

  private answerServerRenewals(method: string, name = "", body = ""): Response {
    const servers = this.serverCertificates;
    if (method === "DELETE") {
      servers.renewals = servers.renewals.filter(({ service }) => service !== name);
      return new Response(null, { status: 204 });
    }
    const { service } = JSON.parse(body);
    const saved = { service, key_id: "the-key", created_by: "ada", created_at: DATE };
    servers.renewals.push(saved);
    const access = { directory: `/acme/staging/${service}/directory`, secret: "the-secret" };
    return Response.json({ ...saved, ...access }, { status: 201 });
  }

  private answerInstalled(method: string, { pathname: path, searchParams }: URL, body: string): Response {
    if (method === "POST") return this.answerUpload(searchParams);
    if (path.endsWith("/workspaces")) {
      const plugin = this.installed.find(({ name }) => path.includes(`/${name}/`));
      return Response.json(
        plugin && Object.assign(plugin, { workspaces: allowed(JSON.parse(body).workspaces) }),
      );
    }
    const offer = this.offers.find(({ name }) => name === nameIn(path));
    const { repository = "", third_party = false } = offer ?? {};
    const document = {
      version: "",
      repository,
      third_party,
      installed_at: DATE,
      uploaded_by: null,
      workspaces: null,
      ...JSON.parse(body || "{}"),
    };
    this.installed = change(this.installed, method, path, JSON.stringify(document));
    this.missing = this.missing.filter((name) => !this.installed.some((plugin) => plugin.name === name));
    if (method === "DELETE") return new Response(null, { status: 204 });
    if (method === "GET") return Response.json({ items: this.installed, missing: this.missing });
    return answerCollection(this.installed, path);
  }

  private answerUpload(query: URLSearchParams): Response {
    const { name, version } = this.package;
    const previous = this.installed.find((plugin) => plugin.name === name);
    const plugin: InstalledPlugin = {
      name,
      version,
      repository: "",
      third_party: true,
      installed_at: DATE,
      uploaded_by: "ada",
      workspaces: query.has("workspace") ? allowed(query.getAll("workspace")) : (previous?.workspaces ?? []),
    };
    if (!query.has("dry_run"))
      this.installed = [...this.installed.filter((plugin) => plugin.name !== name), plugin];
    return Response.json(plugin);
  }

  private answerUsers(method: string, name: string | undefined, body: string): Response {
    if (method === "GET") {
      return Response.json(name ? this.users.find((user) => user.name === name) : { items: this.users });
    }
    const others = this.users.filter((user) => user.name !== name);
    if (method === "DELETE") {
      this.users = others;
      return new Response(null, { status: 204 });
    }
    const user = { name, ...JSON.parse(body), ...DATES };
    this.users = [...others, user];
    return Response.json(user);
  }

  private answerAudit(query: URLSearchParams): Response {
    const before = Number(query.get("before") ?? Number.POSITIVE_INFINITY);
    const found = this.auditLog.filter(({ id }) => id < before);
    const items = found.slice(0, AUDIT_PAGE);
    return Response.json({ items, next: found.length > AUDIT_PAGE ? items.at(-1)?.id : undefined });
  }

  private answerObjects(method: string, kind: Kind, name: string | undefined, body: string): Response {
    const others = this.objects[kind].filter((object) => object.name !== name);
    if (method === "POST" || method === "PUT") {
      const document = JSON.parse(body);
      const object = stored(document.name, { ...document, updated_at: new Date().toISOString() });
      this.objects[kind] = [...others, object];
      const key = kind === "keys" && method === "POST" ? { key: "soaig_secret" } : {};
      return Response.json({ ...object, ...key });
    }
    if (method === "DELETE") {
      this.objects[kind] = others;
      return new Response(null, { status: 204 });
    }
    if (!name) return Response.json({ items: this.objects[kind] });
    const object = this.objects[kind].find((candidate) => candidate.name === name);
    if (object) return Response.json(object);
    const message = "This object does not exist.";
    return Response.json({ error: { code: "not_found", message } }, { status: 404 });
  }
}

function wrongCode(): Response {
  const problems = [{ path: "code", message: "is wrong, or was already used" }];
  const error = { code: "invalid", message: "The object is not valid.", problems };
  return Response.json({ error }, { status: 422 });
}

const nameIn = (path: string) => decodeURIComponent(path.split("/")[3] ?? "");

/** What a PUT or a DELETE makes of a collection such as the groups. */
function change<T extends { name: string }>(items: T[], method: string, path: string, body: string): T[] {
  const name = nameIn(path);
  const others = items.filter((item) => item.name !== name);
  if (method === "PUT") return [...others, { data_planes: 0, ...JSON.parse(body), name }];
  return method === "DELETE" ? others : items;
}

const allowed = (workspaces: string[]) => (workspaces.includes("*") ? null : workspaces);

function answerCollection(items: { name: string }[], path: string): Response {
  const name = nameIn(path);
  return Response.json(name ? (items.find((item) => item.name === name) ?? {}) : { items });
}
