/** What the portal reads from the Admin API. The contract is api/openapi.yaml in soaig-core. */

export const KINDS = ["services", "routes", "upstreams", "consumers", "keys", "plugins"] as const;

/** A collection of a workspace, as named in URLs and in declarative files. */
export type Kind = (typeof KINDS)[number];

/** none closes a workspace that the role in EVERY_WORKSPACE opens. */
export type Role = "viewer" | "editor" | "none";

/** What someone may do. An administrator may do everything, and needs no role. */
export interface Rights {
  administrator: boolean;
  /** Role by workspace. EVERY_WORKSPACE gives the one of the workspaces that are not listed. */
  roles: Record<string, Role>;
}

export const EVERY_WORKSPACE = "*";

/** Who someone is. What is unknown is absent. */
export interface Profile {
  first_name?: string;
  last_name?: string;
  email?: string;
}

/** Who the portal speaks for. */
export interface Me extends Rights, Profile {
  name: string;
  /** Signed in with the identity provider, which decides of the rights. */
  external?: boolean;
  /** End of the session. Absent for SOAIG_ADMIN_TOKEN, which is not a user. */
  expires_at?: string;
  /** Minutes without activity after which the session ends. Absent when only its end counts. */
  idle_minutes?: number;
  /** Absent when no authenticator application can sign this person in. */
  authenticator?: Authenticator;
}

/** What a person has besides their password. */
export interface Authenticator {
  active: boolean;
  /** How many are left. */
  recovery_codes: number;
}

/** What may be required after a password. */
export const FACTORS = ["app", "email"] as const;
export type Factor = (typeof FACTORS)[number];

export interface SecondFactor {
  /** One of them is required. None of them when a password is enough. */
  methods: Factor[];
  /** Those that the control plane can check. */
  available: Factor[];
  /** How many users could not receive a code by email. */
  users_without_email: number;
}

/** What to type in an application, and the same for a QR code. */
export interface AuthenticatorSecret {
  secret: string;
  uri: string;
}

/** The password is right: what comes next. */
export interface Challenge {
  challenge: string;
  method: Factor;
  /** A part of the address that received the code. */
  sent_to?: string;
  /** The application to add. Absent when the person already has one. */
  setup?: AuthenticatorSecret;
}

export interface OpenedSession {
  token: string;
  /** When an application was just added. They are never shown again. */
  recovery_codes?: string[];
}

export type SignInAnswer = OpenedSession | Challenge;

/** What a user form saves. */
export interface UserDocument extends Rights, Profile {
  password?: string;
}

export interface User extends Rights, Profile {
  name: string;
  /** Managed by the identity provider: no password, no tokens, and the rights of the groups. */
  external?: boolean;
  /** Has an authenticator application. */
  authenticator?: boolean;
  created_at: string;
  updated_at: string;
  last_seen_at?: string;
}

/** A group of the identity provider, with the rights that it gives. */
export interface Group extends Rights {
  name: string;
}

export interface SignInMethods {
  /** The identity provider, if any. */
  oidc: { name: string } | null;
  /** Null when nobody may create an account. */
  sign_up: Invitation | null;
  /** Whether the control plane has an administrator token. */
  admin_token: boolean;
  /** Whether nobody has an account yet. */
  first_administrator: boolean;
  /** Whether a browser of another machine must come in HTTPS. */
  https_only: boolean;
}

/** What someone who opened a link of `soaig-control-plane admin-link` chooses. */
export interface AdminLink {
  code: string;
  name: string;
  password: string;
}

/** What a person needs to know to create an account. */
export interface Invitation {
  email_domains: string[];
  /** The workspace `shop` serves `shop.<host_domain>`. */
  host_domain: string;
  /** False when only the identity provider can tell who owns an address. */
  emails: boolean;
}

/** Of someone who opened the link of an email, or who comes back from the identity provider. */
export type NewAccount =
  | { code: string; name: string; password: string; first_name: string; last_name: string }
  | { code: string; verifier: string; name: string };

export interface SignUpDocument extends Omit<Invitation, "emails"> {
  enabled: boolean;
  /** The only ones that the new workspaces may use. Null for all of them. */
  plugins: string[] | null;
  /** Serves the new workspaces. Null for none. */
  cluster: string | null;
}

/** Who may create an account and a workspace. */
export interface SignUp extends SignUpDocument {
  /** False when the control plane has no way to know who people are. */
  available: boolean;
}

/** What a cluster of gateways receives. */
export interface ClusterDocument {
  workspaces: string[];
  /** Kubernetes accounts of its pods, as `namespace:name`. Only administrators see them. */
  service_accounts?: string[];
}

export interface Cluster extends ClusterDocument {
  name: string;
  /** Number of gateways that reported in the last hour. */
  data_planes: number;
}

/** Lets gateways join this control plane. */
export interface JoinToken {
  /** The one of the gateway, without cluster. */
  name: string;
  /** With a cluster, any number of gateways join it. Without, a single one does. */
  cluster?: string;
  created_at: string;
  expires_at: string;
  last_used_at?: string;
}

/** Missing when a token has all the rights of its user. */
export type TokenScope = "monitoring";

/** A personal token, for scripts and agents. */
export interface Token {
  name: string;
  created_at: string;
  expires_at: string;
  scope?: TokenScope;
}

/** How bad a problem is, the worst first. */
export type Severity = "critical" | "warning" | "info";

export interface AlertsDocument {
  addresses: string[];
  /** The lowest one that is worth an email. */
  min_severity: Severity;
}

/** Who receives the problems by email. */
export interface Alerts extends AlertsDocument {
  /** False when the control plane has no server to send them. */
  enabled: boolean;
}

/** A service on a public page, with the name that its readers see. */
export interface PublicService {
  service: string;
  name: string;
}

export interface StatusPageDocument {
  title: string;
  time_zone: string;
  services: PublicService[];
}

/** The public page of a workspace. */
export interface StatusPage extends StatusPageDocument {
  /** False when nothing looks for outages: the link does not answer. */
  enabled: boolean;
  /** Its address on the control plane. Whoever has it reads the page. */
  path: string;
}

/** The kinds of objects that the audit log follows, as it names them. */
export const AUDITED_KINDS = [
  "service",
  "route",
  "upstream",
  "consumer",
  "key",
  "plugin",
  "workspace",
  "cluster",
  "user",
  "token",
  "group",
  "ban",
  "alerts",
  "status_page",
  "installed_plugin",
  "certificate",
  "client_authority",
  "client_certificate",
  "server_authority",
  "server_certificate",
  "server_renewal",
  "sign_up",
  "second_factor",
  "join_token",
  "data_plane",
] as const;
export type AuditedKind = (typeof AUDITED_KINDS)[number];

export interface AuditEntry {
  id: number;
  at: string;
  author: string;
  action: Change["action"];
  /** Absent for what belongs to none, such as a user. */
  workspace?: string;
  kind: AuditedKind;
  name: string;
  before?: ObjectDocument;
  after?: ObjectDocument;
}

export interface AuditFilter {
  workspace?: string;
  kind?: string;
  name?: string;
  author?: string;
}

export interface AuditPage {
  items: AuditEntry[];
  /** Where the next page starts. Absent on the last one. */
  next?: number;
}

/** An object as its author writes it. Its fields are described by the JSON Schema of its kind. */
export type ObjectDocument = Record<string, unknown>;

/** An object of a workspace, written by someone or brought by a plugin. */
export interface NamedObject extends ObjectDocument {
  id: string;
  name: string;
  workspace: string;
}

/** An object as the Admin API returns it. */
export interface StoredObject extends NamedObject {
  created_at: string;
  updated_at: string;
}

export type WorkspaceType = "production" | "non-production";

/** What an administrator decides for a workspace. */
export interface WorkspaceSettings {
  /** Whether it serves production. A label, which changes nothing else. Null when nobody said it. */
  type: WorkspaceType | null;
  /** The only ones that its routes serve. Null when it serves all the traffic. */
  hosts: string[] | null;
  /** The only ones that it may configure. Null when it may use all of them. */
  plugins: string[] | null;
  /** The user to contact, who gets no right from it. Null when there is none. */
  manager: string | null;
  /** Whether an authority signs a certificate for each of its domains. */
  automatic_certificates: boolean;
  /** Who signs the certificates that its clients must show, in PEM. Null when it asks for none. */
  client_authorities: string | null;
  /** The certificates that these authorities revoked, in PEM. Null without a list. */
  client_revocations: string | null;
}

export interface Workspace extends WorkspaceSettings {
  name: string;
  /** Absent without a manager. */
  manager_profile?: Profile;
  created_at: string;
}

/** What a certificate says. */
export interface CertificateDescription {
  names: string[];
  /** Who signed it. */
  issuer: string;
  fingerprint: string;
  not_before: string;
  not_after: string;
}

/** For the domains of a workspace, or for the services that check their clients. */
export type CertificatePurpose = "server" | "client";

/** A certificate that an administrator gave. */
export interface Certificate extends CertificateDescription {
  name: string;
  purpose: CertificatePurpose;
  /** The domains of the workspace that the gateways serve with it. */
  hosts: string[];
  /** False when the control plane lost the key that opens its private key. */
  readable: boolean;
  updated_at: string;
}

/** What the control plane obtains for a domain. */
export interface AutomaticCertificate {
  host: string;
  /** Absent before the first one. */
  certificate?: CertificateDescription;
  /** Why the last attempt failed. */
  problem?: string;
  /** Next attempt, or next look at a certificate that is fine. */
  next_at: string;
}

export interface Certificates {
  /** False when the control plane has no key to encrypt the private ones. */
  available: boolean;
  items: Certificate[];
  /** Address of the authority that signs the automatic ones. */
  authority: string;
  automatic: AutomaticCertificate[];
}

/** The certificate and its key are in PEM. */
export interface CertificateDocument {
  purpose: CertificatePurpose;
  certificate: string;
  private_key: string;
}

/** What signs the certificates of the clients of a workspace. */
export interface ClientAuthority {
  /** In PEM, for the authorities of a workspace. */
  certificate: string;
  not_after: string;
  /** Whether a workspace asks its clients for a certificate of this authority. */
  used: boolean;
}

/** A certificate that an authority of a workspace signed. */
export interface IssuedCertificate {
  serial: string;
  not_before: string;
  not_after: string;
  created_by: string;
  /** Absent while the gateways accept it. */
  revoked_at?: string;
}

export interface ClientCertificate extends IssuedCertificate {
  name: string;
}

export interface ClientCertificates {
  /** False when the control plane has no key to encrypt the one of the authority. */
  available: boolean;
  authority: ClientAuthority | null;
  items: ClientCertificate[];
}

export interface CertificateLife {
  days: number;
  /** From an owner that keeps its private key, in PEM. */
  request?: string;
}

export interface ClientCertificateDocument extends CertificateLife {
  name: string;
}

/** In PEM. This is the only time that the private key is shown. */
export interface NewKeyPair {
  certificate: string;
  /** Absent when the owner sent a request. */
  private_key?: string;
}

export type NewClientCertificate = ClientCertificate & NewKeyPair;

/** What signs the certificates of the servers behind the services of a workspace. */
export interface ServerAuthority {
  certificate: string;
  not_after: string;
}

export interface ServerCertificate extends IssuedCertificate {
  service: string;
  /** The one of the service when it was signed. */
  host: string;
  /** Signed by the authority before the current one. */
  former: boolean;
}

/** Lets the server of a service ask for its certificates itself, with ACME. */
export interface ServerRenewal {
  service: string;
  key_id: string;
  created_by: string;
  created_at: string;
  /** Absent before the first certificate. */
  last_used_at?: string;
}

export interface ServerCertificates {
  /** False when the control plane has no key to encrypt the one of the authority. */
  available: boolean;
  authority: ServerAuthority | null;
  /** The one before, that the gateways accept until somebody removes it. */
  former: ServerAuthority | null;
  /** Whether a service trusts them. */
  used: boolean;
  renewals: ServerRenewal[];
  items: ServerCertificate[];
}

export interface ServerCertificateDocument extends CertificateLife {
  service: string;
}

export type NewServerCertificate = ServerCertificate & NewKeyPair;

/** This is the only time that the secret is shown. */
export interface NewServerRenewal extends ServerRenewal {
  /** Path of the ACME directory, on the control plane. */
  directory: string;
  secret: string;
}

export interface Snapshot {
  version: number;
  created_at: string;
}

export type Scope = "global" | "service" | "route" | "consumer";

/** A plugin with paths of its own needs no service, route or consumer. */
export const OWN_PATHS = "paths";

export interface PluginManifest {
  name: string;
  version: string;
  /** Absent when the plugin does not tell. */
  author?: string;
  summary?: string;
  /** What it does, for whom, and what to know before turning it on. */
  description?: string;
  /** Where to report a problem. */
  issues?: string;
  /** Where its code is. */
  source?: string;
  /** An SVG image, that someone else may have drawn: only show it as an image. */
  logo?: string;
  category?: string;
  /** Plugins run from the highest to the lowest. */
  priority?: number;
  /** When it runs, such as "access", before the service. */
  phases?: string[];
  scopes?: (Scope | typeof OWN_PATHS)[];
  /** The services that it knows by name, and that nobody has to create. */
  services?: Record<string, ObjectDocument>;
  schema: JsonSchema;
}

/** A version of a plugin in the marketplace. */
export interface OfferedVersion {
  version: string;
  /** The versions of Soaig that it works with, such as ">=0.6.0 <1.0.0". */
  soaig: string;
  /** Where its code is, as it was published. */
  source?: string;
  /** Why it cannot be installed here. */
  problem?: string;
}

export interface OfferedPlugin {
  name: string;
  summary: string;
  /** Absent, like the two next ones, when its versions are older than them. What it does, for whom, and what to know before turning it on. */
  description?: string;
  /** Where to report a problem. */
  issues?: string;
  /** An SVG image, that someone else may have drawn: only show it as an image. */
  logo?: string;
  category: string;
  author: string;
  license: string;
  repository: string;
  /** Not made by Soaig, which does not answer for its code. */
  third_party: boolean;
  /** The version that the gateways receive, if any. */
  installed: string | null;
  /** The newest first. */
  versions: OfferedVersion[];
}

/** A plugin that the control plane gives to the gateways, besides those of their image. */
export interface InstalledPlugin {
  name: string;
  version: string;
  repository: string;
  third_party: boolean;
  installed_at: string;
  /** Who sent it as a file, which nobody signed. Null when it comes from the marketplace. */
  uploaded_by: string | null;
  /** The only ones that may use an uploaded plugin, among those that the user may read. Null for all. */
  workspaces: string[] | null;
}

export interface InstalledPlugins {
  items: InstalledPlugin[];
  /** Plugins that a configuration uses and that nothing brings any more, after an update. */
  missing: string[];
}

/** What a plugin brings to its workspace. It follows the plugin, and nobody can change it. */
export interface ProvidedObject extends NamedObject {
  /** Name of the plugin. */
  provided_by: string;
}

export const PROVIDED_KINDS = ["services", "routes", "plugins"] as const;
export type ProvidedKind = (typeof PROVIDED_KINDS)[number];
export type Provided = Record<ProvidedKind, ProvidedObject[]>;

/** An operation of an API that agents may call. The plugin `mcp` describes the other fields. */
export interface McpTool {
  name: string;
  enabled: boolean;
  description: string;
  method: string;
  path: string;
  /** The interface that chat applications open for the answer. Without it, they show text. */
  view?: "data";
}

/** The part of the settings of the plugin `mcp` that comes from an OpenAPI document. */
export interface McpConfig {
  /** Path that comes before the one of every tool. */
  base_path: string;
  tools: McpTool[];
}

export interface SkippedOperation {
  method: string;
  path: string;
  reason: string;
}

/** What the Admin API makes of an OpenAPI document. */
export interface ToolProposal extends McpConfig {
  skipped: SkippedOperation[];
}

/** What a filter of jq gives on an example, or what is wrong. */
export interface FilterOutcome {
  output?: string;
  error?: { source: "filter" | "input" | "result"; message: string; line?: number; column?: number };
}

export interface Change {
  action: "create" | "update" | "delete";
  kind: string;
  name: string;
}

/** Something to fix in a refused configuration. */
export interface Problem {
  /** Written `kind/name`. */
  entity?: string;
  /** Dotted path of the field, such as `config.limits.0.window`. */
  path?: string;
  message: string;
}

export type StatusClass = "1xx" | "2xx" | "3xx" | "4xx" | "5xx";

/** Last report of a gateway. Empty until the first one. */
export interface GatewayStatus {
  version?: string;
  started_at?: number;
  workers?: number;
  connections_active?: number;
  /** What the workers can hold. A request on its way to a service takes a second connection. */
  connections_limit?: number;
  /** A worker is full, or 40% of the connections are taken. Missing from the gateways before 0.4.0. */
  saturated?: boolean;
  worker_load?: WorkerLoad[];
  /** Requests since the start of the gateway. */
  requests?: Record<StatusClass, number>;
  /** Share of each memory zone in use, from 0 to 1. */
  shared_memory?: Record<string, number>;
  plugins?: Record<string, string>;
  targets?: { upstream: string; target: string; healthy: boolean }[];
}

/** Over the last minute. Durations are in seconds. */
export interface WorkerLoad {
  id: number;
  /** Share of one CPU. */
  cpu: number;
  event_loop_lag: number;
  event_loop_lag_max: number;
  saturated: boolean;
}

export type GatewayState = "healthy" | "outdated" | "offline";

export interface Gateway {
  name: string;
  /** Absent when the gateway receives every workspace. */
  cluster?: string;
  state: GatewayState;
  /** Version of Soaig that it runs. */
  agent_version: string;
  /** It runs an older Soaig than the control plane. This says nothing of its configuration. */
  upgrade_needed: boolean;
  snapshot_version: number;
  /** Seconds between two reports. Absent in an older control plane. */
  report_period?: number;
  /** Why the last configuration was refused. */
  last_error?: string;
  status: GatewayStatus | null;
  first_seen_at: string;
  last_seen_at: string;
}

export interface GatewayList {
  items: Gateway[];
  snapshot_version: number;
  /** Version of Soaig that the control plane runs. */
  control_plane_version: string;
  /** Absent in an older control plane, null when it knows none. */
  newer_release?: Release | null;
}

/** What a program read from one of its variables. */
export interface Setting {
  name: string;
  /** In English. Absent for a setting that the control plane does not know. */
  description?: string;
  /** Absent when there is none, or when it is hidden. */
  value?: string;
  default?: string;
  /** Differs from the default. For a hidden one, it is set. */
  changed: boolean;
  hidden: boolean;
}

export interface Settings {
  control_plane: Setting[];
  /** settings is null for an older gateway, which does not tell them. */
  gateways: { name: string; cluster?: string; settings: Setting[] | null }[];
}

/** A version of Soaig on GitHub. */
export interface Release {
  version: string;
  /** Page with the release notes. */
  url: string;
}

/** How a service answered to the gateways lately. */
export interface ServiceActivity {
  workspace: string;
  name: string;
  state: "ok" | "degraded" | "error";
  requests: number;
  errors: number;
  /** Status of the last 5xx answer, if any. */
  last_error_status?: number;
  /** Targets under health checks, if any. */
  targets?: number;
  unhealthy_targets?: number;
}

/** A consumer that sent a request in the last 5 minutes. */
export interface ConsumerActivity {
  workspace: string;
  name: string;
  services: string[];
  last_seen_at: string;
}

export interface Activity {
  services: ServiceActivity[];
  consumers: ConsumerActivity[];
  /** Files that a plugin needs and that a gateway does not find. Absent in an older control plane. */
  missing_secrets?: { workspace: string; name: string }[];
}

/** `attack` and `unreadable` are suspicious. The others say that the request was not inspected to the end. */
export type FindingName = "attack" | "unreadable" | "incomplete" | "failed" | "banned" | "under_attack";

/** Requests of a route during an hour. */
export interface FindingCount {
  workspace: string;
  route: string;
  /** Start of the hour. */
  at: string;
  finding: FindingName;
  refused: boolean;
  requests: number;
}

/** The same requests, all the hours together, when the plugin geoip found the country. */
export interface FindingCountry extends Omit<FindingCount, "at"> {
  /** Two letters, XX when it is not known. */
  country: string;
}

/** A rule that found something. One of the administrator has a name, the others a number and a message. */
export interface MatchedRule {
  id?: number;
  name?: string;
  message?: string;
  /** Where it matched, such as `ARGS:comment`. */
  fields: string[];
}

export interface FindingRule extends Omit<MatchedRule, "fields"> {
  workspace: string;
  route: string;
  /** The plugin that applies it. */
  plugin_id: string;
  /** One of the fields where it matched last. */
  field?: string;
  requests: number;
  last_seen_at: string;
}

export interface FindingRequest {
  workspace: string;
  route: string;
  plugin_id: string;
  at: string;
  request_id: string;
  method: string;
  path: string;
  client: string;
  /** Absent when no plugin looked for it. */
  country?: string;
  consumer?: string;
  finding: FindingName;
  refused: boolean;
  score: number;
  rules: MatchedRule[];
}

/** An address that a workspace refuses for a while, after several attacks. */
export interface Ban {
  workspace: string;
  /** An IPv6 client is banned with its network, such as `2001:db8:1:2::/64`. */
  address: string;
  /** Absent when no plugin looked for it. */
  country?: string;
  /** Where the last refused request arrived. */
  route: string;
  /** 0 when the ban is for requests over a limit. */
  attacks: number;
  /** Requests over a limit that led to the ban, if it is for them. */
  refusals?: number;
  /** What AbuseIPDB says of the address, from 0 to 100, if it was asked. */
  abuse_score?: number;
  /** How many bans the address had lately, with this one. */
  bans: number;
  banned_at: string;
  expires_at: string;
}

/** What the gateways found suspicious in the last 24 hours. */
export interface Findings {
  /** Start of the oldest hour. */
  since: string;
  counts: FindingCount[];
  countries: FindingCountry[];
  rules: FindingRule[];
  requests: FindingRequest[];
}

/** What a consumer used of an amount of tokens, in the current window. */
export interface TokenBudget {
  workspace: string;
  consumer: string;
  /** The plugin that sets it. */
  plugin_id: string;
  window: "day" | "month";
  limit: number;
  used: number;
  remaining: number;
  resets_at: string;
  /** The gateways count together. Otherwise, each one applies the limit alone. */
  shared: boolean;
  last_used_at: string;
}

/** Requests of the last hour from a country. */
export interface CountryTraffic {
  workspace: string;
  /** Absent for the gateways without cluster. */
  cluster?: string;
  /** Two letters, XX when the country is not known. */
  country: string;
  requests: number;
}

/** Which requests to follow. A service or a route needs its workspace. */
export interface LiveFilter {
  cluster?: string;
  workspace?: string;
  service?: string;
  route?: string;
}

/** A request that a gateway has just answered. */
export interface LiveRequest {
  at: string;
  gateway: string;
  cluster?: string;
  request_id: string;
  method: string;
  host: string;
  /** Without its query, which may hold secrets. */
  path: string;
  status: number;
  client: string;
  /** Two letters, with the plugin geoip. */
  country?: string;
  /** Absent, as the service and the route, when no route accepts the request. */
  workspace?: string;
  service?: string;
  route?: string;
  consumer?: string;
  duration_ms: number;
}

export interface LiveRequests {
  /** The oldest first. */
  items: LiveRequest[];
  /** How many others passed. */
  skipped: number;
  /** Where the next reading starts. */
  next: number;
}

/** What the calls of a consumer to a route cost over a month, at one price. */
export interface Cost {
  workspace: string;
  service: string;
  route: string;
  /** Absent for the calls without consumer. */
  consumer?: string;
  /** Price of one call, or of a million tokens when there is a token_type. */
  price: number;
  /** Such as EUR. */
  currency: string;
  calls: number;
  cost: number;
  /** The fields below are only there for tokens. Another item counts their calls. */
  token_type?: "input" | "cached_input" | "cache_write" | "output";
  /** Service that answered, which is not always the one of the route. */
  provider?: string;
  /** Absent for the models that no price names. */
  model?: string;
  tokens?: number;
}

export interface Costs {
  /** Such as 2026-12, in UTC. */
  month: string;
  /** Those that have costs, the latest first. */
  months: string[];
  items: Cost[];
}

/** What the calls may cost in a month: all those of a workspace, or of a service, a route or a consumer. */
export interface CostBudget {
  /** The plugin that sets it. */
  plugin_id: string;
  workspace: string;
  name: string;
  service?: string;
  route?: string;
  consumer?: string;
  currency: string;
  budget: number;
  spent: number;
  /** Part of the budget that gives a first warning, from 0 to 1. */
  alert_at: number;
  over_budget: "alert" | "block";
  /** True when each consumer has this budget for itself: there is one item for each of them. */
  each_consumer?: boolean;
}

export interface CostBudgets {
  /** The current one, in UTC. */
  month: string;
  resets_at: string;
  items: CostBudget[];
}

/** The current month and every workspace by default. */
export interface CostFilter {
  month?: string;
  workspace?: string;
}

/** The part of JSON Schema that the forms understand. */
export interface JsonSchema {
  type?: string | string[];
  title?: string;
  description?: string;
  default?: unknown;
  enum?: unknown[];
  format?: string;
  pattern?: string;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  contentMediaType?: string;
  items?: JsonSchema;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  /** Several ways to be complete, such as a host or a path. */
  anyOf?: JsonSchema[];
  oneOf?: JsonSchema[];
  additionalProperties?: boolean | JsonSchema;
  /** Kind of the object of the workspace that this value names, such as "service". */
  "x-soaig-entity"?: string;
  /** Where a plugin must run for this setting to exist. Everywhere without it. */
  "x-soaig-scopes"?: string[];
  /** The values of a text or of an enum, in plain words. */
  "x-soaig-choices"?: Choice[];
}

export interface Choice {
  value: string;
  label: string;
  /** What the name that may follow the value stands for, as in "ARGS:page". Without it, none can. */
  name?: string;
}
