import type {
  Certificate,
  ClientCertificate,
  Gateway,
  JsonSchema,
  Kind,
  LiveRequest,
  PluginManifest,
  ServerCertificate,
  StoredObject,
} from "../api/types";

/** Short versions of the schemas of soaig-core, with one field of each sort. */
export const SCHEMAS: Record<Kind, JsonSchema> = {
  services: {
    type: "object",
    required: ["name", "host"],
    properties: {
      name: { type: "string" },
      protocol: { enum: ["http", "https"], default: "http" },
      enabled: { type: "boolean", default: true },
      host: {
        type: "string",
        description: "Host name of the API. It is also the Host header and the TLS name.",
      },
      port: { type: "integer", minimum: 1, maximum: 65535 },
      upstream: { type: "string" },
      max_body_size: { type: "integer", minimum: 1 },
      retries: { type: "integer", minimum: 0, default: 2 },
      read_timeout: { type: "integer", minimum: 1, default: 60000 },
      authorities: { type: "string", contentMediaType: "application/x-pem-file" },
      workspace_authority: { type: "boolean" },
      notes: { type: "string", contentMediaType: "text/plain" },
    },
  },
  routes: {
    type: "object",
    required: ["name", "service"],
    properties: {
      name: { type: "string" },
      service: { type: "string" },
      enabled: { type: "boolean", default: true },
      paths: { type: "array", items: { type: "string" } },
      headers: { type: "object", additionalProperties: { type: "array", items: { type: "string" } } },
      strip_path: { type: "boolean", default: true },
      retries: { type: "integer", minimum: 0 },
      read_timeout: { type: "integer", minimum: 1 },
    },
  },
  upstreams: {
    type: "object",
    required: ["name", "targets"],
    properties: {
      name: { type: "string" },
      targets: {
        type: "array",
        items: {
          type: "object",
          required: ["host", "port"],
          properties: { host: { type: "string" }, port: { type: "integer" } },
        },
      },
      health_check: { type: "object", properties: { path: { type: "string", default: "/" } } },
    },
  },
  consumers: {
    type: "object",
    required: ["name"],
    properties: {
      name: { type: "string" },
      groups: { type: "array", items: { type: "string" }, default: [] },
    },
  },
  keys: {
    type: "object",
    required: ["name", "consumer", "sha256"],
    properties: {
      name: { type: "string" },
      consumer: { type: "string" },
      sha256: { type: "string" },
      expires_at: { type: "string", format: "date-time" },
    },
  },
  plugins: {
    type: "object",
    required: ["name", "plugin"],
    properties: {
      name: { type: "string" },
      plugin: { type: "string" },
      enabled: { type: "boolean", default: true },
      priority: { type: "integer", minimum: 1, maximum: 10000 },
      service: { type: "string" },
      route: { type: "string" },
      consumer: { type: "string" },
      paths: { type: "array", items: { type: "string" } },
      hosts: { type: "array", items: { type: "string" } },
      config: { type: "object", default: {} },
    },
  },
};

export const MANIFESTS: PluginManifest[] = [
  {
    name: "rate-limiting",
    version: "0.1.0",
    author: "Soaig",
    summary: "Limits requests per second, minute, hour or day.",
    description: "Tells the client when to come back.",
    issues: "https://github.com/soaig-org/soaig-core/issues",
    logo: '<svg xmlns="http://www.w3.org/2000/svg"><path d="M4 18h16"/></svg>',
    category: "traffic",
    priority: 900,
    phases: ["access", "header_filter"],
    scopes: ["global", "service", "route", "consumer"],
    schema: {
      type: "object",
      required: ["limits"],
      properties: {
        limits: {
          type: "array",
          items: {
            type: "object",
            required: ["window", "limit"],
            properties: { window: { enum: ["second", "day"] }, limit: { type: "integer", minimum: 1 } },
          },
        },
      },
    },
  },
  {
    name: "waf",
    version: "0.1.0",
    priority: 870,
    phases: ["access"],
    scopes: ["global", "service", "route", "consumer"],
    schema: {
      type: "object",
      properties: {
        exceptions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              rule: { type: "integer", minimum: 911000, maximum: 948999 },
              field: { type: "string", pattern: "^(ARGS|REQUEST_HEADERS)(:.+)?$" },
            },
          },
        },
      },
    },
  },
  {
    name: "key-auth",
    version: "0.1.0",
    category: "authentication",
    priority: 1000,
    phases: ["access"],
    scopes: ["global", "service", "route"],
    schema: { type: "object", properties: {} },
  },
  {
    name: "under-attack",
    version: "0.1.0",
    category: "security",
    priority: 945,
    phases: ["access"],
    scopes: ["global", "service", "route"],
    schema: {
      type: "object",
      properties: {
        ends_at: { type: "string", format: "date-time" },
        refuse: { type: "boolean", default: false },
        requests: { type: "integer", default: 10 },
        connections: { type: "integer", default: 5 },
        total: { type: "integer", default: 100 },
      },
    },
  },
  {
    name: "ping",
    version: "1.0.0",
    scopes: ["global", "route"],
    schema: { type: "object", properties: {} },
  },
  {
    name: "llm",
    version: "0.2.0",
    priority: 780,
    phases: ["access"],
    scopes: ["paths", "service", "route"],
    services: { openai: { host: "api.openai.com" }, orders: { host: "known.example.com" } },
    schema: {
      type: "object",
      required: ["providers", "format"],
      properties: {
        providers: {
          "x-soaig-scopes": ["paths"],
          type: "array",
          items: {
            type: "object",
            required: ["provider"],
            properties: { provider: { type: "string", "x-soaig-entity": "service" } },
          },
        },
        format: { "x-soaig-scopes": ["service", "route"], enum: ["openai", "anthropic"] },
      },
    },
  },
  {
    name: "mcp",
    version: "0.1.0",
    author: "Soaig",
    summary: "Offers an API to AI agents.",
    category: "ai",
    priority: 600,
    phases: ["access"],
    scopes: ["route"],
    schema: { type: "object", properties: {} },
  },
  {
    name: "pricing",
    version: "0.1.0",
    author: "Soaig",
    summary: "Gives a price to the calls.",
    category: "ai",
    priority: 700,
    phases: ["access"],
    scopes: ["route"],
    schema: { type: "object", properties: {} },
  },
];

export function stored(name: string, fields: Record<string, unknown> = {}): StoredObject {
  const date = "2026-12-21T12:00:00Z";
  return { id: `id-${name}`, workspace: "default", created_at: date, updated_at: date, name, ...fields };
}

export function liveRequest(fields: Partial<LiveRequest> = {}): LiveRequest {
  return {
    at: "2026-12-21T12:00:00.5Z",
    gateway: "gateway-1",
    request_id: crypto.randomUUID(),
    method: "GET",
    host: "api.example.com",
    path: "/orders",
    status: 200,
    client: "192.0.2.1",
    workspace: "default",
    service: "orders",
    route: "orders",
    duration_ms: 12.4,
    ...fields,
  };
}

export function gateway(fields: Partial<Gateway> = {}): Gateway {
  return {
    name: "gateway-1",
    state: "healthy",
    agent_version: "0.4.0",
    upgrade_needed: false,
    snapshot_version: 7,
    first_seen_at: "2026-12-21T12:00:00Z",
    last_seen_at: "2026-12-21T12:00:00Z",
    status: {
      version: "0.4.0",
      started_at: 1797854400,
      workers: 4,
      connections_active: 12,
      requests: { "1xx": 0, "2xx": 1000, "3xx": 0, "4xx": 0, "5xx": 0 },
      shared_memory: { soaig_metrics: 0.25, custom: 0.5 },
      plugins: { jwt: "0.1.0", acl: "0.1.0" },
      targets: [
        { upstream: "orders", target: "10.0.0.1:80", healthy: true },
        { upstream: "orders", target: "10.0.0.2:80", healthy: false },
      ],
    },
    ...fields,
  };
}

/** A certificate that is good for a year. */
export function certificate(name: string, change: Partial<Certificate> = {}): Certificate {
  const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
  return {
    name,
    purpose: "server",
    names: ["shop.example.com"],
    hosts: ["shop.example.com"],
    issuer: "Example CA",
    fingerprint: "ab".repeat(32),
    not_before: inDays(-1),
    not_after: inDays(365),
    readable: true,
    updated_at: inDays(-1),
    ...change,
  };
}

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

/** The certificate of a client, good for 90 days. */
export function clientCertificate(name: string, change: Partial<ClientCertificate> = {}): ClientCertificate {
  return { serial: "1", name, not_before: inDays(0), not_after: inDays(90), created_by: "ada", ...change };
}

/** The certificate of the server of a service, good for a year. */
export function serverCertificate(
  service: string,
  change: Partial<ServerCertificate> = {},
): ServerCertificate {
  return {
    serial: "1",
    service,
    host: `${service}.internal`,
    not_before: inDays(0),
    not_after: inDays(365),
    created_by: "ada",
    former: false,
    ...change,
  };
}
