/** What the portal reads from the Admin API. The contract is api/openapi.yaml in soaig-core. */

export const KINDS = ["services", "routes", "upstreams", "consumers", "keys", "plugins"] as const;

/** A collection of a workspace, as named in URLs and in declarative files. */
export type Kind = (typeof KINDS)[number];

/** An object as its author writes it. Its fields are described by the JSON Schema of its kind. */
export type ObjectDocument = Record<string, unknown>;

/** An object as the Admin API returns it. */
export interface StoredObject extends ObjectDocument {
  id: string;
  name: string;
  workspace: string;
  created_at: string;
  updated_at: string;
}

export interface Workspace {
  name: string;
  created_at: string;
}

export interface Snapshot {
  version: number;
  created_at: string;
}

export type Scope = "global" | "service" | "route" | "consumer";

export interface PluginManifest {
  name: string;
  version: string;
  summary?: string;
  category?: string;
  scopes?: Scope[];
  schema: JsonSchema;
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
  /** Requests since the start of the gateway. */
  requests?: Record<StatusClass, number>;
  /** Share of each memory zone in use, from 0 to 1. */
  shared_memory?: Record<string, number>;
  plugins?: Record<string, string>;
  targets?: { upstream: string; target: string; healthy: boolean }[];
}

export type GatewayState = "healthy" | "outdated" | "offline";

export interface Gateway {
  name: string;
  state: GatewayState;
  agent_version?: string;
  snapshot_version: number;
  /** Why the last configuration was refused. */
  last_error?: string;
  status: GatewayStatus | null;
  first_seen_at: string;
  last_seen_at: string;
}

export interface GatewayList {
  items: Gateway[];
  snapshot_version: number;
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
  contentMediaType?: string;
  items?: JsonSchema;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  additionalProperties?: boolean | JsonSchema;
}
