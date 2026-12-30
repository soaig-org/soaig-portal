interface Drawing {
  /** The part filled with a light tint. */
  tint: string;
  /** Other outlines. */
  line?: string;
}

const SPARK = "M10 3c.6 3.2 1.8 4.4 5 5-3.2.6-4.4 1.8-5 5-.6-3.2-1.8-4.4-5-5 3.2-.6 4.4-1.8 5-5z";

/** What each official plugin does, on a grid of 24, drawn for the portal. */
export const PLUGIN_DRAWINGS = new Map<string, Drawing>([
  [
    "acl",
    {
      tint: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.6 3-5.5 6.5-5.5s5.9 1.9 6.5 5.5z",
      line: "M15.5 10l2 2 4-4",
    },
  ],
  ["agent-guard", { tint: "M9 9h6v6H9z", line: "M19.5 7A9 9 0 1 0 21 12M20 3v4.5h-4.5" }],
  ["ban", { tint: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", line: "M5.7 5.7l12.6 12.6" }],
  [
    "compression",
    {
      tint: "M4 10h16v4H4z",
      line: "M12 2v5M9.5 4.5L12 7l2.5-2.5M12 22v-5M9.5 19.5L12 17l2.5 2.5",
    },
  ],
  [
    "connection-limiting",
    {
      tint: "M9 6h6v12H9z",
      line: "M2.5 8h3M2.5 12h3M2.5 16h3M15 12h6.5M18.5 9l3 3-3 3",
    },
  ],
  [
    "correlation-id",
    {
      tint: "M5.5 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18.5 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
      line: "M8.5 12h7M12 4v3M12 17v3",
    },
  ],
  [
    "cors",
    {
      tint: "M12 6.8a6 6 0 0 1 0 10.4 6 6 0 0 1 0-10.4z",
      line: "M9 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM15 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z",
    },
  ],
  [
    "data-mapper",
    {
      tint: "M3 4h7v6H3zM14 14h7v6h-7z",
      line: "M14 7h4a2 2 0 0 1 2 2v2M10 17H6a2 2 0 0 1-2-2v-2M18 9.5l2 2 2-2M2 14.5l2-2 2 2",
    },
  ],
  [
    "fluent-bit",
    { tint: "M12 3c4 4.8 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6.2 6-11z", line: "M9 14a3 3 0 0 0 3 3" },
  ],
  [
    "geoip",
    {
      tint: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
      line: "M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18",
    },
  ],
  ["http-log", { tint: "M5 3h14v18H5z", line: "M9 8h.01M12 8h3M9 12h.01M12 12h3M9 16h.01M12 16h3" }],
  ["ip-restriction", { tint: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z", line: "M9 11.5h6" }],
  [
    "jwt",
    {
      tint: "M15 7h4a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-4z",
      line: "M15 7H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10M9 7v10",
    },
  ],
  [
    "key-auth",
    { tint: "M15.5 13.5a5 5 0 1 0 0-10 5 5 0 0 0 0 10z", line: "M12 12l-8 8M6 18l2.5 2.5M9 15l2 2" },
  ],
  [
    "llm-cache",
    {
      tint: "M3 5h18v11h-8l-4 4v-4H3z",
      line: "M8.5 10.5a3.5 3.5 0 0 1 6.3-2.1M15.5 6.5v2.4h-2.4M15.5 10.5a3.5 3.5 0 0 1-6.3 2.1",
    },
  ],
  [
    "llm-proxy",
    {
      tint: "M4 4h16v11h-8l-5 5v-5H4z",
      line: "M12 6.5c.4 1.9 1.1 2.6 3 3-1.9.4-2.6 1.1-3 3-.4-1.9-1.1-2.6-3-3 1.9-.4 2.6-1.1 3-3z",
    },
  ],
  [
    "mcp",
    {
      tint: "M6 8h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z",
      line: "M12 8V4M9 12.5h.01M15 12.5h.01M9.5 15.8h5M1.8 12v3M22.2 12v3",
    },
  ],
  [
    "mock",
    {
      tint: "M5 5c4 2 10 2 14 0v7c0 5-3 8-7 8s-7-3-7-8z",
      line: "M9 10.5h.01M15 10.5h.01M9 14.5c2 1.8 4 1.8 6 0",
    },
  ],
  [
    "oidc",
    {
      tint: "M8 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c.5-3.6 2.7-5.5 6-5.5s5.5 1.9 6 5.5z",
      line: "M14 4h6v16h-3M12.5 11H17M15 8.5l2.5 2.5-2.5 2.5",
    },
  ],
  ["opentelemetry", { tint: "M3 4h11v4H3zM7 10h10v4H7zM12 16h9v4h-9z" }],
  ["pricing", { tint: "M12.5 3H20v7.5L11 20l-8-8z", line: "M16 7h.01M8.5 12l3.5 3.5" }],
  ["prometheus", { tint: "M5 13h3v7H5zM10.5 5h3v15h-3zM16 10h3v10h-3z", line: "M3 20h18" }],
  ["rate-limiting", { tint: "M4.5 18a9 9 0 1 1 15 0z", line: "M12 14l3.5-4.5" }],
  ["redirect", { tint: "M3 4h6v6H3z", line: "M9 7h5a4 4 0 0 1 4 4v8M14.5 15.5L18 19l3.5-3.5" }],
  ["request-size-limiting", { tint: "M12 3l8 4.5v9L12 21l-8-4.5v-9z", line: "M4 7.5l8 4.5 8-4.5M12 12v9" }],
  ["request-transformer", { tint: SPARK, line: "M3 18h18M18 15l3 3-3 3" }],
  ["request-validator", { tint: "M5 3h9l5 5v13H5z", line: "M14 3v5h5M8.5 14.5l2.5 2.5 4.5-5" }],
  [
    "response-cache",
    {
      tint: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z",
      line: "M4 6v12c0 1.7 3.1 3 7 3M20 6v4M4 12c0 1.6 2.8 2.8 6.5 3M18 12l-4 5h5l-4 5",
    },
  ],
  ["response-transformer", { tint: SPARK, line: "M21 18H3M6 15l-3 3 3 3" }],
  [
    "secret-mask",
    { tint: "M3 5h18v11h-8l-4 4v-4H3z", line: "M7.5 10.5h.01M10.5 10.5h.01M13.5 10.5h.01M16.5 10.5h.01" },
  ],
  [
    "semantic-cache",
    {
      tint: "M3 5h18v11h-8l-4 4v-4H3z",
      line: "M7.5 9.2c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0M7.5 12.7c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0",
    },
  ],
  [
    "siem",
    {
      tint: "M12 3.5a6 6 0 0 0-6 6V13l-2 4h16l-2-4V9.5a6 6 0 0 0-6-6z",
      line: "M10 20.5h4M12 8v3M12 13.5h.01",
    },
  ],
  [
    "token-budget",
    {
      tint: "M4 6.5C4 4.6 7.6 3 12 3s8 1.6 8 3.5S16.4 10 12 10 4 8.4 4 6.5z",
      line: "M4 6.5V12c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5V6.5M4 12v5.5C4 19.4 7.6 21 12 21s8-1.6 8-3.5V12",
    },
  ],
  [
    "tool-acl",
    {
      tint: "M4 4h16v16H4z",
      line: "M7 9l1.5 1.5L11 8M14 9.5h3M7.5 13.5l3 3M10.5 13.5l-3 3M14 15h3",
    },
  ],
  [
    "under-attack",
    {
      tint: "M12 3l7.5 3v5.5c0 4.6-3 7.9-7.5 9.5-4.5-1.6-7.5-4.9-7.5-9.5V6z",
      line: "M13 7.5L9.5 12.5h5L11 17",
    },
  ],
  [
    "upstream-auth",
    {
      tint: "M7.5 12.5a4 4 0 0 1-.3-8A5.5 5.5 0 0 1 17.6 6a3.3 3.3 0 0 1-.4 6.5z",
      line: "M8 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM10.5 18.5H18M15 18.5V21M18 18.5v2",
    },
  ],
  [
    "waf",
    {
      tint: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z",
      line: "M5.3 9.5h13.4M6 14.5h12M12 4.5v5M9 9.5v5M15 9.5v5M12 14.5v5",
    },
  ],
  [
    "webhook-signature",
    {
      tint: "M15.5 14.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z",
      line: "M13 9l1.8 1.8L18.2 7.4M12.5 13.7L11.5 21l4-2 4 2-1-7.3M2 6h5M2 9h4M2 12h5",
    },
  ],
]);

/** A plug, for the plugins that the portal does not know. */
export const DEFAULT_DRAWING: Drawing = { tint: "M6 8h12v4a6 6 0 0 1-12 0z", line: "M9 3v5M15 3v5M12 18v3" };
